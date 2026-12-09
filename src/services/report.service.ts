// // // export default new ReportService();
// // import { Op } from "sequelize";
// // import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// // import paymentSplitRepository from "../repositories/paymentSplit.repository";
// // import cardReissueRepository from "../repositories/cardReissue.repository";
// // import customerPackageRepository from "../repositories/customerPackage.repository";
// // import { LocationRepository } from "../repositories/location.repository";
// // import Device from "../db/models/device";
// // import { istStart, istEnd, istHour, istDayOfWeek } from "../utils/date.util";
// // import { getPartyCollection } from "./partyCollection.service";

// // import { ForbiddenError } from "../utils/errors/app.error";
// // import User from "../db/models/user";
// // import Customer from "../db/models/customer";
// // import Card from "../db/models/card";
// // import CardResetLog from "../db/models/cardResetingLog";
// // import RedemptionItem from "../db/models/redemptionItem";
// // import DirectSale from "../db/models/directSale";
// // import DirectSaleItem from "../db/models/directSaleItem";
// // import Location from "../db/models/location";
// // import {
// //   PaymentReportQuery,
// //   LostCardReportQuery,
// //   CustomerActivityReportQuery,
// //   CustomerPackageReportQuery,
// //   TokenRedeemReportQuery,
// //   DirectSaleReportQuery,
// //   CardReversalReportQuery,
// //   VipCustomerReportQuery,
// //   NewVsReturningReportQuery,
// //   BranchComparisonReportQuery,
// //   StaffPerformanceReportQuery,
// // } from "../dto/report.dto";

// // const locationRepository = new LocationRepository();

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // class ReportService {
// //   private resolveLocationFilter(
// //     creator: CreatorContext,
// //     requestedLocationId?: string,
// //   ): string[] | undefined {
// //     if (creator.role === "tenant_super_admin") {
// //       return requestedLocationId ? [requestedLocationId] : undefined;
// //     }
// //     if (
// //       requestedLocationId &&
// //       !creator.locationIds.includes(requestedLocationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You don't have access to that branch's reports",
// //       );
// //     }
// //     return creator.locationIds;
// //   }

// //   async getPaymentReport(creator: CreatorContext, query: PaymentReportQuery) {
// //     const locationFilter = this.resolveLocationFilter(
// //       creator,
// //       query.locationId,
// //     );

// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);
// //     const page = query.page ?? 1;
// //     const pageSize = query.pageSize ?? 50;

// //     const where: any = {
// //       type: "recharge",
// //       createdAt: { [Op.between]: [startDate, endDate] },
// //     };
// //     if (locationFilter) where.locationId = locationFilter;
// //     if (query.paymentMode) where.paymentMode = query.paymentMode;
// //     if (query.cashierId) where.cashierId = query.cashierId;
// //     if (!query.includeReversed) where.isReversed = false;

// //     const [rows, total] = await Promise.all([
// //       walletTransactionRepository.findForReport(
// //         creator.tenantId,
// //         where,
// //         pageSize,
// //         (page - 1) * pageSize,
// //       ),
// //       walletTransactionRepository.countForReport(creator.tenantId, where),
// //     ]);

// //     // MOVED UP (was fetched further down) - the online list below needs the
// //     // full result set before the card / customer lookups run.
// //     const allMatching = await walletTransactionRepository.findAllForReport(
// //       creator.tenantId,
// //       where,
// //     );
// //     // NEW - online (app / Razorpay) payments: no cashier is involved, so
// //     // nobody at the counter knows where this money came from. Newest first,
// //     // capped so a very long range cannot make the response huge (the totals
// //     // below always count every one).
// //     const ONLINE_LIST_CAP = 200;
// //     const onlineAll = allMatching.filter((t) => t.cashierId === null);
// //     const onlineListTxs = [...onlineAll]
// //       .sort(
// //         (a, b) =>
// //           new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
// //       )
// //       .slice(0, ONLINE_LIST_CAP);

// //     const cashierIds = [
// //       ...new Set(rows.map((r) => r.cashierId).filter(Boolean)),
// //     ] as string[];
// //     const reversedByIds = [
// //       ...new Set(rows.map((r) => (r as any).reversedBy).filter(Boolean)),
// //     ] as string[];
// //     const allUserIds = [...new Set([...cashierIds, ...reversedByIds])];
// //     const users = allUserIds.length
// //       ? await User.findAll({ where: { id: allUserIds } })
// //       : [];
// //     const userMap = new Map(users.map((u) => [u.id, u.name]));

// //     const locationIds = [
// //       ...new Set([...rows, ...onlineListTxs].map((r) => r.locationId)),
// //     ];
// //     const locations = await Promise.all(
// //       locationIds.map((id) =>
// //         locationRepository.findByIdForTenant(creator.tenantId, id),
// //       ),
// //     );
// //     const locationMap = new Map(
// //       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
// //     );

// //     // NEW - which card / which customer each payment was for (display
// //     // only). Wallet transaction -> card -> customer, all tenant-scoped,
// //     // and a missing/unassigned card or customer just shows "—".
// //     //
// //     // A card's CURRENT customer is not always who paid: when a card is
// //     // reset or recycled, card.customerId is cleared and the card can go
// //     // to someone else. Every such reset writes a card_reset_logs row
// //     // holding the customer it had until that moment, so for a payment
// //     // made BEFORE a later reset, the owner at payment time is that log's
// //     // previousCustomerId (the first reset after the payment); only a
// //     // payment made after the card's last reset belongs to the current
// //     // customer. Read-only - no schema change.
// //     const cardIds = [
// //       ...new Set(
// //         [...rows, ...onlineListTxs].map((r) => r.cardId).filter(Boolean),
// //       ),
// //     ] as string[];
// //     const cards = cardIds.length
// //       ? await Card.findAll({
// //           where: { id: cardIds, tenantId: creator.tenantId },
// //         })
// //       : [];
// //     const cardMap = new Map(cards.map((c) => [c.id, c]));
// //     const resetLogs = cardIds.length
// //       ? await CardResetLog.findAll({
// //           where: { cardId: cardIds, tenantId: creator.tenantId },
// //           order: [["createdAt", "ASC"]],
// //         })
// //       : [];
// //     const resetsByCard = new Map<string, CardResetLog[]>();
// //     for (const log of resetLogs) {
// //       const list = resetsByCard.get(log.cardId) ?? [];
// //       list.push(log);
// //       resetsByCard.set(log.cardId, list);
// //     }
// //     const ownerAt = (cardId: string, paidAt: Date): string | null => {
// //       const nextReset = (resetsByCard.get(cardId) ?? []).find(
// //         (l) => new Date(l.createdAt).getTime() > new Date(paidAt).getTime(),
// //       );
// //       if (nextReset) return nextReset.previousCustomerId;
// //       return cardMap.get(cardId)?.customerId ?? null;
// //     };
// //     const customerIds = [
// //       ...new Set(
// //         [
// //           ...cards.map((c) => c.customerId),
// //           ...resetLogs.map((l) => l.previousCustomerId),
// //         ].filter(Boolean),
// //       ),
// //     ] as string[];
// //     const customers = customerIds.length
// //       ? await Customer.findAll({
// //           where: { id: customerIds, tenantId: creator.tenantId },
// //         })
// //       : [];
// //     const customerNameMap = new Map(customers.map((c) => [c.id, c.name]));

// //     const detailedRows = await Promise.all(
// //       rows.map(async (r) => {
// //         const splits =
// //           r.paymentMode === "MIXED"
// //             ? await paymentSplitRepository.findByTransaction(
// //                 creator.tenantId,
// //                 r.id,
// //               )
// //             : [];
// //         const card = r.cardId ? cardMap.get(r.cardId) : undefined;
// //         const ownerId = r.cardId ? ownerAt(r.cardId, r.createdAt) : null;
// //         return {
// //           id: r.id,
// //           createdAt: r.createdAt,
// //           finalAmount: r.finalAmount,
// //           amountMain: r.amountMain,
// //           amountBonus: r.amountBonus,
// //           paymentMode: r.paymentMode,
// //           isReversed: (r as any).isReversed,
// //           locationName: locationMap.get(r.locationId) ?? "—",
// //           customerName: ownerId ? (customerNameMap.get(ownerId) ?? "—") : "—",
// //           cardRfid: card?.rfidUid ?? "—",
// //           cashierName: r.cashierId
// //             ? (userMap.get(r.cashierId) ?? "Unknown")
// //             : "System",
// //           splits: splits.map((s) => ({
// //             paymentMode: s.paymentMode,
// //             amount: s.amount,
// //           })),
// //           reversal: (r as any).isReversed
// //             ? {
// //                 reason: (r as any).reversalReason,
// //                 remarks: (r as any).reversalRemarks,
// //                 reversedAt: (r as any).reversedAt,
// //                 reversedByName: (r as any).reversedBy
// //                   ? (userMap.get((r as any).reversedBy) ?? "Unknown")
// //                   : null,
// //               }
// //             : null,
// //         };
// //       }),
// //     );

// //     const byTender: Record<string, number> = { CASH: 0, CARD: 0, UPI: 0 };

// //     for (const t of allMatching) {
// //       if (t.paymentMode === "MIXED") {
// //         const splits = await paymentSplitRepository.findByTransaction(
// //           creator.tenantId,
// //           t.id,
// //         );
// //         for (const s of splits) {
// //           byTender[s.paymentMode] =
// //             (byTender[s.paymentMode] ?? 0) + parseFloat(s.amount);
// //         }
// //       } else if (t.paymentMode) {
// //         byTender[t.paymentMode] =
// //           (byTender[t.paymentMode] ?? 0) + parseFloat(t.finalAmount);
// //       }
// //     }

// //     const totalCollected = Object.values(byTender).reduce((a, b) => a + b, 0);
// //     const transactionCount = allMatching.length;

// //     const reversedCount = await walletTransactionRepository.countForReport(
// //       creator.tenantId,
// //       {
// //         ...where,
// //         isReversed: true,
// //       },
// //     );

// //     // NEW - party payments (booking_payments) were never part of this
// //     // report, so a day with a Rs.32,100 party showed only the card money.
// //     // They are returned SEPARATELY (not mixed into the paginated card
// //     // rows above, and not added into totalCollected, so every existing
// //     // number keeps its meaning) and the screen shows them as their own
// //     // block with a combined grand total.
// //     // Same filters as the report: branch, cashier (= who took the
// //     // payment) and payment mode. A "MIXED" filter can never match a party
// //     // payment (they are always one mode), so it yields none.
// //     const partyTenderFilter =
// //       query.paymentMode === "CASH" ||
// //       query.paymentMode === "CARD" ||
// //       query.paymentMode === "UPI"
// //         ? (query.paymentMode.toLowerCase() as "cash" | "card" | "upi")
// //         : undefined;
// //     const party =
// //       query.paymentMode && !partyTenderFilter
// //         ? null
// //         : await getPartyCollection({
// //             tenantId: creator.tenantId,
// //             locationIds: locationFilter,
// //             from: startDate,
// //             to: endDate,
// //             recordedBy: query.cashierId,
// //             tender: partyTenderFilter,
// //             withRows: true,
// //           });
// //     const partyTotal = party?.total ?? 0;

// //     // NEW - online money per tender (online payments are always a single
// //     // CARD or UPI tender, never MIXED). In-store = summary - online.
// //     const onlineByTender: Record<string, number> = { CASH: 0, CARD: 0, UPI: 0 };
// //     let onlineTotal = 0;
// //     for (const t of onlineAll) {
// //       const amt = parseFloat(t.finalAmount);
// //       onlineTotal += amt;
// //       if (t.paymentMode && t.paymentMode !== "MIXED") {
// //         onlineByTender[t.paymentMode] =
// //           (onlineByTender[t.paymentMode] ?? 0) + amt;
// //       }
// //     }
// //     const onlinePayments = onlineListTxs.map((t) => {
// //       const ownerId = t.cardId ? ownerAt(t.cardId, t.createdAt) : null;
// //       const original = (t as any).originalPaymentMode as string | null;
// //       return {
// //         id: t.id,
// //         createdAt: t.createdAt,
// //         amount: t.finalAmount,
// //         tender: t.paymentMode,
// //         // set when staff corrected the mode afterwards (e.g. UPI -> CARD)
// //         originalTender:
// //           original && original !== t.paymentMode ? original : null,
// //         customerName: ownerId ? (customerNameMap.get(ownerId) ?? "—") : "—",
// //         cardRfid: t.cardId ? (cardMap.get(t.cardId)?.rfidUid ?? "—") : "—",
// //         locationName: locationMap.get(t.locationId) ?? "—",
// //         isReversed: !!(t as any).isReversed,
// //       };
// //     });

// //     return {
// //       // NEW - app / online payments, already counted inside summary.
// //       online: {
// //         total: onlineTotal.toFixed(2),
// //         count: onlineAll.length,
// //         byTender: {
// //           CASH: onlineByTender.CASH.toFixed(2),
// //           CARD: onlineByTender.CARD.toFixed(2),
// //           UPI: onlineByTender.UPI.toFixed(2),
// //         },
// //         payments: onlinePayments,
// //         listCapped: onlineAll.length > ONLINE_LIST_CAP,
// //       },
// //       party: {
// //         total: partyTotal.toFixed(2),
// //         count: party?.count ?? 0,
// //         byTender: {
// //           CASH: (party?.byTender.cash ?? 0).toFixed(2),
// //           CARD: (party?.byTender.card ?? 0).toFixed(2),
// //           UPI: (party?.byTender.upi ?? 0).toFixed(2),
// //         },
// //         reversedTotal: (party?.reversedTotal ?? 0).toFixed(2),
// //         reversedCount: party?.reversedCount ?? 0,
// //         // every payment in the range, newest last; voided ones flagged
// //         payments: party?.rows ?? [],
// //         // card money + party money, per mode and overall
// //         grandTotal: (totalCollected + partyTotal).toFixed(2),
// //         grandByTender: {
// //           CASH: (byTender.CASH + (party?.byTender.cash ?? 0)).toFixed(2),
// //           CARD: (byTender.CARD + (party?.byTender.card ?? 0)).toFixed(2),
// //           UPI: (byTender.UPI + (party?.byTender.upi ?? 0)).toFixed(2),
// //         },
// //       },
// //       summary: {
// //         totalCollected: totalCollected.toFixed(2),
// //         transactionCount,
// //         averageTransaction:
// //           transactionCount > 0
// //             ? (totalCollected / transactionCount).toFixed(2)
// //             : "0.00",
// //         byTender: {
// //           CASH: byTender.CASH.toFixed(2),
// //           CARD: byTender.CARD.toFixed(2),
// //           UPI: byTender.UPI.toFixed(2),
// //         },
// //         reversedCount,
// //       },
// //       transactions: detailedRows,
// //       pagination: { page, pageSize, total },
// //     };
// //   }

// //   async getLostCardReport(creator: CreatorContext, query: LostCardReportQuery) {
// //     const locationFilter = this.resolveLocationFilter(
// //       creator,
// //       query.locationId,
// //     );

// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);
// //     const page = query.page ?? 1;
// //     const pageSize = query.pageSize ?? 50;

// //     const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
// //     if (locationFilter) where.locationId = locationFilter;
// //     if (query.reason) where.reason = query.reason;

// //     const [rows, total] = await Promise.all([
// //       cardReissueRepository.findForReport(
// //         creator.tenantId,
// //         where,
// //         pageSize,
// //         (page - 1) * pageSize,
// //       ),
// //       cardReissueRepository.countForReport(creator.tenantId, where),
// //     ]);

// //     const staffIds = [...new Set(rows.map((r) => r.reissuedBy))];
// //     const customerIds = [...new Set(rows.map((r) => r.customerId))];
// //     const [staff, customers] = await Promise.all([
// //       staffIds.length
// //         ? User.findAll({ where: { id: staffIds } })
// //         : Promise.resolve([]),
// //       customerIds.length
// //         ? Customer.findAll({ where: { id: customerIds } })
// //         : Promise.resolve([]),
// //     ]);
// //     const staffMap = new Map(staff.map((u) => [u.id, u.name]));
// //     const customerMap = new Map(
// //       customers.map((c) => [c.id, { name: c.name, phone: c.phone }]),
// //     );

// //     const locationIds = [...new Set(rows.map((r) => r.locationId))];
// //     const locations = await Promise.all(
// //       locationIds.map((id) =>
// //         locationRepository.findByIdForTenant(creator.tenantId, id),
// //       ),
// //     );
// //     const locationMap = new Map(
// //       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
// //     );

// //     const feeTransactionIds = rows
// //       .map((r) => r.feeTransactionId)
// //       .filter(Boolean) as string[];
// //     const feeTransactions = feeTransactionIds.length
// //       ? await Promise.all(
// //           feeTransactionIds.map((id) =>
// //             walletTransactionRepository.findByIdForTenant(creator.tenantId, id),
// //           ),
// //         )
// //       : [];
// //     const feeTxMap = new Map(
// //       feeTransactions.filter(Boolean).map((t) => [t!.id, t!]),
// //     );

// //     const detailedRows = await Promise.all(
// //       rows.map(async (r) => {
// //         const feeTx = r.feeTransactionId
// //           ? feeTxMap.get(r.feeTransactionId)
// //           : null;
// //         const splits =
// //           feeTx?.paymentMode === "MIXED"
// //             ? await paymentSplitRepository.findByTransaction(
// //                 creator.tenantId,
// //                 feeTx.id,
// //               )
// //             : [];
// //         return {
// //           id: r.id,
// //           createdAt: r.createdAt,
// //           oldCardRfid: (r as any).oldCard?.rfidUid ?? "—",
// //           newCardRfid: (r as any).newCard?.rfidUid ?? "—",
// //           customerName: customerMap.get(r.customerId)?.name ?? "Unknown",
// //           customerPhone: customerMap.get(r.customerId)?.phone ?? "—",
// //           locationName: locationMap.get(r.locationId) ?? "—",
// //           reissuedByName: staffMap.get(r.reissuedBy) ?? "Unknown",
// //           reason: r.reason,
// //           remarks: r.remarks,
// //           feeAmount: feeTx?.finalAmount ?? "0.00",
// //           feePaymentMode: feeTx?.paymentMode ?? null,
// //           feeSplits: splits.map((s) => ({
// //             paymentMode: s.paymentMode,
// //             amount: s.amount,
// //           })),
// //           mainBalanceCarried: r.mainBalanceCarried,
// //           bonusBalanceCarried: r.bonusBalanceCarried,
// //           ticketBalanceCarried: r.ticketBalanceCarried,
// //         };
// //       }),
// //     );

// //     const allMatching = await cardReissueRepository.findAllForReport(
// //       creator.tenantId,
// //       where,
// //     );
// //     let totalFees = 0;
// //     let totalBalanceProtected = 0;
// //     const byReason: Record<string, number> = {
// //       lost: 0,
// //       damaged: 0,
// //       stolen: 0,
// //       other: 0,
// //     };

// //     for (const r of allMatching) {
// //       byReason[r.reason] = (byReason[r.reason] ?? 0) + 1;
// //       totalBalanceProtected +=
// //         parseFloat(r.mainBalanceCarried) + parseFloat(r.bonusBalanceCarried);
// //       if (r.feeTransactionId) {
// //         const tx = await walletTransactionRepository.findByIdForTenant(
// //           creator.tenantId,
// //           r.feeTransactionId,
// //         );
// //         if (tx) totalFees += parseFloat(tx.finalAmount);
// //       }
// //     }

// //     const totalReissues = allMatching.length;

// //     return {
// //       summary: {
// //         totalReissues,
// //         totalFeesCollected: totalFees.toFixed(2),
// //         averageFee:
// //           totalReissues > 0 ? (totalFees / totalReissues).toFixed(2) : "0.00",
// //         totalBalanceProtected: totalBalanceProtected.toFixed(2),
// //         byReason,
// //       },
// //       reissues: detailedRows,
// //       pagination: { page, pageSize, total },
// //     };
// //   }

// //   // NEW - Customer Activity / Balance Report. Grouped BY CUSTOMER (not
// //   // by transaction), across ALL their transactions in the range,
// //   // regardless of which card was used - a reissue mid-day shouldn't
// //   // split a customer's day into two invisible halves. Pagination
// //   // happens AFTER grouping, since the unit here is "a customer," not
// //   // "a row."
// //   // async getCustomerActivityReport(
// //   //   creator: CreatorContext,
// //   //   query: CustomerActivityReportQuery,
// //   // ) {
// //   //   const locationFilter = this.resolveLocationFilter(
// //   //     creator,
// //   //     query.locationId,
// //   //   );
// //   //   const startDate = new Date(`${query.startDate}T00:00:00`);
// //   //   const endDate = new Date(`${query.endDate}T23:59:59`);
// //   //   const page = query.page ?? 1;
// //   //   const pageSize = query.pageSize ?? 25;

// //   //   const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
// //   //   if (locationFilter) where.locationId = locationFilter;

// //   //   const emptyResult = {
// //   //     summary: {
// //   //       totalCustomers: 0,
// //   //       totalRecharged: "0.00",
// //   //       totalSpent: "0.00",
// //   //       totalReversed: "0.00",
// //   //       totalReissueFees: "0.00",
// //   //     },
// //   //     customers: [] as any[],
// //   //     pagination: { page, pageSize, total: 0 },
// //   //   };

// //   //   const allTxs = await walletTransactionRepository.findAllForReport(
// //   //     creator.tenantId,
// //   //     where,
// //   //   );
// //   //   if (allTxs.length === 0) return emptyResult;

// //   //   const cardIds = [...new Set(allTxs.map((t) => t.cardId))];
// //   //   const cards = await Card.findAll({ where: { id: cardIds } });
// //   //   const cardMap = new Map(cards.map((c) => [c.id, c]));

// //   //   const customerIds = [
// //   //     ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
// //   //   ] as string[];
// //   //   let matchedCustomers = customerIds.length
// //   //     ? await Customer.findAll({ where: { id: customerIds } })
// //   //     : [];
// //   //   if (query.search) {
// //   //     const term = query.search.toLowerCase();
// //   //     matchedCustomers = matchedCustomers.filter(
// //   //       (c) =>
// //   //         (c.name ?? "").toLowerCase().includes(term) ||
// //   //         (c.phone ?? "").includes(term),
// //   //     );
// //   //   }
// //   //   const allowedCustomerIds = new Set(matchedCustomers.map((c) => c.id));
// //   //   const customerMap = new Map(matchedCustomers.map((c) => [c.id, c]));
// //   //   if (allowedCustomerIds.size === 0) return emptyResult;

// //   //   const staffIds = [
// //   //     ...new Set(allTxs.map((t) => t.cashierId).filter(Boolean)),
// //   //   ] as string[];
// //   //   const reversedByIds = [
// //   //     ...new Set(allTxs.map((t) => (t as any).reversedBy).filter(Boolean)),
// //   //   ] as string[];
// //   //   const allUserIds = [...new Set([...staffIds, ...reversedByIds])];
// //   //   const users = allUserIds.length
// //   //     ? await User.findAll({ where: { id: allUserIds } })
// //   //     : [];
// //   //   const userMap = new Map(users.map((u) => [u.id, u.name]));

// //   //   const groups = new Map<string, any>();
// //   //   for (const t of allTxs) {
// //   //     const card = cardMap.get(t.cardId);
// //   //     if (!card || !card.customerId || !allowedCustomerIds.has(card.customerId))
// //   //       continue;

// //   //     if (!groups.has(card.customerId)) {
// //   //       groups.set(card.customerId, {
// //   //         customerId: card.customerId,
// //   //         totalRecharged: 0,
// //   //         totalSpent: 0,
// //   //         totalReversed: 0,
// //   //         totalReissueFees: 0,
// //   //         ticketsWon: 0,
// //   //         ticketsDeposited: 0,
// //   //         transactionCount: 0,
// //   //         lastActivityAt: t.createdAt,
// //   //         cardsTouched: new Set<string>(),
// //   //         rawTxs: [] as any[],
// //   //       });
// //   //     }
// //   //     const g = groups.get(card.customerId);
// //   //     g.transactionCount += 1;
// //   //     g.cardsTouched.add(card.id);
// //   //     if (new Date(t.createdAt) > new Date(g.lastActivityAt))
// //   //       g.lastActivityAt = t.createdAt;

// //   //     const finalAmount = parseFloat(t.finalAmount || "0");
// //   //     if (t.type === "recharge") g.totalRecharged += finalAmount;
// //   //     else if (t.type === "deduct") g.totalSpent += finalAmount;
// //   //     else if (t.type === "reversal") g.totalReversed += finalAmount;
// //   //     else if (t.type === "reissue_fee") g.totalReissueFees += finalAmount;
// //   //     else if (t.type === "ticket_credit") g.ticketsWon += t.amountTickets || 0;
// //   //     else if (t.type === "ticket_deposit")
// //   //       g.ticketsDeposited += t.amountTickets || 0;

// //   //     g.rawTxs.push(t);
// //   //   }

// //   //   let summaryRecharged = 0,
// //   //     summarySpent = 0,
// //   //     summaryReversed = 0,
// //   //     summaryReissueFees = 0;
// //   //   for (const g of groups.values()) {
// //   //     summaryRecharged += g.totalRecharged;
// //   //     summarySpent += g.totalSpent;
// //   //     summaryReversed += g.totalReversed;
// //   //     summaryReissueFees += g.totalReissueFees;
// //   //   }

// //   //   const allGroups = [...groups.values()].sort(
// //   //     (a, b) =>
// //   //       new Date(b.lastActivityAt).getTime() -
// //   //       new Date(a.lastActivityAt).getTime(),
// //   //   );
// //   //   const total = allGroups.length;
// //   //   const pageGroups = allGroups.slice((page - 1) * pageSize, page * pageSize);

// //   //   // Splits/reversal detail only enriched for the CURRENT PAGE's
// //   //   // transactions - doing this for every customer in the whole date
// //   //   // range upfront would be wasteful for a busy day.
// //   //   const customers = await Promise.all(
// //   //     pageGroups.map(async (g) => {
// //   //       const customer = customerMap.get(g.customerId);
// //   //       const cardsTouched = [...g.cardsTouched]
// //   //         .map((id) => cardMap.get(id))
// //   //         .filter(Boolean) as any[];
// //   //       const activeCard =
// //   //         cardsTouched.find((c) => c.status === "active") ??
// //   //         cardsTouched[cardsTouched.length - 1];

// //   //       const sortedRaw = [...g.rawTxs].sort(
// //   //         (a: any, b: any) =>
// //   //           new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
// //   //       );

// //   //       const transactions = await Promise.all(
// //   //         sortedRaw.map(async (t: any) => {
// //   //           const card = cardMap.get(t.cardId);
// //   //           const splits =
// //   //             t.paymentMode === "MIXED"
// //   //               ? await paymentSplitRepository.findByTransaction(
// //   //                   creator.tenantId,
// //   //                   t.id,
// //   //                 )
// //   //               : [];
// //   //           return {
// //   //             id: t.id,
// //   //             createdAt: t.createdAt,
// //   //             type: t.type,
// //   //             cardRfid: card?.rfidUid ?? "—",
// //   //             finalAmount: t.finalAmount,
// //   //             amountMain: t.amountMain,
// //   //             amountBonus: t.amountBonus,
// //   //             amountTickets: t.amountTickets,
// //   //             paymentMode: t.paymentMode,
// //   //             splits: splits.map((s) => ({
// //   //               paymentMode: s.paymentMode,
// //   //               amount: s.amount,
// //   //             })),
// //   //             isReversed: t.isReversed,
// //   //             cashierName: t.cashierId
// //   //               ? (userMap.get(t.cashierId) ?? "Unknown")
// //   //               : "System",
// //   //             reversal: t.isReversed
// //   //               ? {
// //   //                   reason: t.reversalReason,
// //   //                   remarks: t.reversalRemarks,
// //   //                   reversedAt: t.reversedAt,
// //   //                   reversedByName: t.reversedBy
// //   //                     ? (userMap.get(t.reversedBy) ?? "Unknown")
// //   //                     : null,
// //   //                 }
// //   //               : null,
// //   //           };
// //   //         }),
// //   //       );

// //   //       return {
// //   //         customerId: g.customerId,
// //   //         customerName: customer?.name ?? "Unknown",
// //   //         customerPhone: customer?.phone ?? "—",
// //   //         cardRfid: activeCard?.rfidUid ?? "—",
// //   //         cardStatus: activeCard?.status ?? "unassigned",
// //   //         currentMainBalance: activeCard?.mainBalance ?? "0.00",
// //   //         currentBonusBalance: activeCard?.bonusBalance ?? "0.00",
// //   //         currentTicketBalance: activeCard?.ticketBalance ?? 0,
// //   //         totalRecharged: g.totalRecharged.toFixed(2),
// //   //         totalSpent: g.totalSpent.toFixed(2),
// //   //         totalReversed: g.totalReversed.toFixed(2),
// //   //         totalReissueFees: g.totalReissueFees.toFixed(2),
// //   //         ticketsWon: g.ticketsWon,
// //   //         ticketsDeposited: g.ticketsDeposited,
// //   //         transactionCount: g.transactionCount,
// //   //         lastActivityAt: g.lastActivityAt,
// //   //         multipleCardsUsed: cardsTouched.length > 1,
// //   //         transactions,
// //   //       };
// //   //     }),
// //   //   );

// //   //   return {
// //   //     summary: {
// //   //       totalCustomers: total,
// //   //       totalRecharged: summaryRecharged.toFixed(2),
// //   //       totalSpent: summarySpent.toFixed(2),
// //   //       totalReversed: summaryReversed.toFixed(2),
// //   //       totalReissueFees: summaryReissueFees.toFixed(2),
// //   //     },
// //   //     customers,
// //   //     pagination: { page, pageSize, total },
// //   //   };
// //   // }
// //   async getCustomerActivityReport(
// //     creator: CreatorContext,
// //     query: CustomerActivityReportQuery,
// //   ) {
// //     const locationFilter = this.resolveLocationFilter(
// //       creator,
// //       query.locationId,
// //     );
// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);
// //     const page = query.page ?? 1;
// //     const pageSize = query.pageSize ?? 25;

// //     const emptyResult = {
// //       summary: {
// //         totalCustomers: 0,
// //         totalRecharged: "0.00",
// //         totalSpent: "0.00",
// //         totalReversed: "0.00",
// //         totalReissueFees: "0.00",
// //       },
// //       customers: [] as any[],
// //       pagination: { page, pageSize, total: 0 },
// //     };

// //     // Tap-to-filter. A tapped RFID resolves to exactly one customer,
// //     // bypassing the fuzzy name/phone search entirely - a wrong card
// //     // scanned or a card with no customer both surface as an explicit
// //     // tapError, rather than silently falling back to "show everyone,"
// //     // which would be a confusing failure mode right at a cashier
// //     // counter.
// //     let tapFilterCustomerId: string | undefined;
// //     if (query.rfidUid) {
// //       const tappedCard = await Card.findOne({
// //         where: { tenantId: creator.tenantId, rfidUid: query.rfidUid },
// //       });
// //       if (!tappedCard || !tappedCard.customerId) {
// //         return {
// //           ...emptyResult,
// //           tapError: !tappedCard
// //             ? "No card registered with this RFID"
// //             : "This card isn't linked to a customer yet",
// //         };
// //       }
// //       tapFilterCustomerId = tappedCard.customerId;
// //     }

// //     const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
// //     if (locationFilter) where.locationId = locationFilter;

// //     const allTxs = await walletTransactionRepository.findAllForReport(
// //       creator.tenantId,
// //       where,
// //     );
// //     if (allTxs.length === 0) return emptyResult;

// //     const cardIds = [...new Set(allTxs.map((t) => t.cardId))];
// //     const cards = await Card.findAll({ where: { id: cardIds } });
// //     const cardMap = new Map(cards.map((c) => [c.id, c]));

// //     // NEW - device batch-lookup, same pattern getTransactionHistory()
// //     // already uses in card.service.ts. Without this, every play row
// //     // shows a generic "Play / Deduction" label with no way to tell
// //     // which physical machine it happened on.
// //     const deviceIds = [
// //       ...new Set(allTxs.map((t: any) => t.deviceId).filter(Boolean)),
// //     ] as string[];
// //     const devices = deviceIds.length
// //       ? await Device.findAll({
// //           where: { id: deviceIds },
// //           attributes: ["id", "name", "machineNo"],
// //         })
// //       : [];
// //     const deviceMap = new Map(devices.map((d) => [d.id, d]));

// //     const customerIds = [
// //       ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
// //     ] as string[];
// //     let matchedCustomers = customerIds.length
// //       ? await Customer.findAll({ where: { id: customerIds } })
// //       : [];

// //     // Tap-filter takes priority over the text search box. If both are
// //     // somehow present in one request, the tap wins - it's the more
// //     // precise, deliberate action.
// //     if (tapFilterCustomerId) {
// //       matchedCustomers = matchedCustomers.filter(
// //         (c) => c.id === tapFilterCustomerId,
// //       );
// //     } else if (query.search) {
// //       const term = query.search.toLowerCase();
// //       matchedCustomers = matchedCustomers.filter(
// //         (c) =>
// //           (c.name ?? "").toLowerCase().includes(term) ||
// //           (c.phone ?? "").includes(term),
// //       );
// //     }
// //     const allowedCustomerIds = new Set(matchedCustomers.map((c) => c.id));
// //     const customerMap = new Map(matchedCustomers.map((c) => [c.id, c]));
// //     if (allowedCustomerIds.size === 0) {
// //       // A tap that resolved to a real customer with no transactions in
// //       // this date range deserves a different message than a generic
// //       // "no results" - the customer exists, they just didn't transact
// //       // within the selected range.
// //       if (tapFilterCustomerId) {
// //         return {
// //           ...emptyResult,
// //           tapError: "No activity for this customer in the selected date range",
// //         };
// //       }
// //       return emptyResult;
// //     }

// //     const staffIds = [
// //       ...new Set(allTxs.map((t) => t.cashierId).filter(Boolean)),
// //     ] as string[];
// //     const reversedByIds = [
// //       ...new Set(allTxs.map((t) => (t as any).reversedBy).filter(Boolean)),
// //     ] as string[];
// //     const allUserIds = [...new Set([...staffIds, ...reversedByIds])];
// //     const users = allUserIds.length
// //       ? await User.findAll({ where: { id: allUserIds } })
// //       : [];
// //     const userMap = new Map(users.map((u) => [u.id, u.name]));

// //     const groups = new Map<string, any>();
// //     for (const t of allTxs) {
// //       const card = cardMap.get(t.cardId);
// //       if (!card || !card.customerId || !allowedCustomerIds.has(card.customerId))
// //         continue;

// //       if (!groups.has(card.customerId)) {
// //         groups.set(card.customerId, {
// //           customerId: card.customerId,
// //           totalRecharged: 0,
// //           totalSpent: 0,
// //           totalReversed: 0,
// //           totalReissueFees: 0,
// //           ticketsWon: 0,
// //           ticketsDeposited: 0,
// //           transactionCount: 0,
// //           lastActivityAt: t.createdAt,
// //           cardsTouched: new Set<string>(),
// //           rawTxs: [] as any[],
// //         });
// //       }
// //       const g = groups.get(card.customerId);
// //       g.transactionCount += 1;
// //       g.cardsTouched.add(card.id);
// //       if (new Date(t.createdAt) > new Date(g.lastActivityAt))
// //         g.lastActivityAt = t.createdAt;

// //       const finalAmount = parseFloat(t.finalAmount || "0");
// //       if (t.type === "recharge") g.totalRecharged += finalAmount;
// //       else if (t.type === "deduct") g.totalSpent += finalAmount;
// //       else if (t.type === "reversal") g.totalReversed += finalAmount;
// //       else if (t.type === "reissue_fee") g.totalReissueFees += finalAmount;
// //       else if (t.type === "ticket_credit") g.ticketsWon += t.amountTickets || 0;
// //       else if (t.type === "ticket_deposit")
// //         g.ticketsDeposited += t.amountTickets || 0;

// //       g.rawTxs.push(t);
// //     }

// //     let summaryRecharged = 0,
// //       summarySpent = 0,
// //       summaryReversed = 0,
// //       summaryReissueFees = 0;
// //     for (const g of groups.values()) {
// //       summaryRecharged += g.totalRecharged;
// //       summarySpent += g.totalSpent;
// //       summaryReversed += g.totalReversed;
// //       summaryReissueFees += g.totalReissueFees;
// //     }

// //     const allGroups = [...groups.values()].sort(
// //       (a, b) =>
// //         new Date(b.lastActivityAt).getTime() -
// //         new Date(a.lastActivityAt).getTime(),
// //     );
// //     const total = allGroups.length;
// //     const pageGroups = allGroups.slice((page - 1) * pageSize, page * pageSize);

// //     // Splits/reversal detail only enriched for the CURRENT PAGE's
// //     // transactions - doing this for every customer in the whole date
// //     // range upfront would be wasteful for a busy day.
// //     const customers = await Promise.all(
// //       pageGroups.map(async (g) => {
// //         const customer = customerMap.get(g.customerId);
// //         const cardsTouched = [...g.cardsTouched]
// //           .map((id) => cardMap.get(id))
// //           .filter(Boolean) as any[];
// //         const activeCard =
// //           cardsTouched.find((c) => c.status === "active") ??
// //           cardsTouched[cardsTouched.length - 1];

// //         const sortedRaw = [...g.rawTxs].sort(
// //           (a: any, b: any) =>
// //             new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
// //         );

// //         const transactions = await Promise.all(
// //           sortedRaw.map(async (t: any) => {
// //             const card = cardMap.get(t.cardId);
// //             const splits =
// //               t.paymentMode === "MIXED"
// //                 ? await paymentSplitRepository.findByTransaction(
// //                     creator.tenantId,
// //                     t.id,
// //                   )
// //                 : [];
// //             return {
// //               id: t.id,
// //               createdAt: t.createdAt,
// //               type: t.type,
// //               cardRfid: card?.rfidUid ?? "—",
// //               finalAmount: t.finalAmount,
// //               amountMain: t.amountMain,
// //               amountBonus: t.amountBonus,
// //               amountTickets: t.amountTickets,
// //               paymentMode: t.paymentMode,
// //               // NEW - which physical machine this play happened on,
// //               // so the frontend can show the actual game name instead
// //               // of a generic "Play / Deduction" label.
// //               deviceName: t.deviceId
// //                 ? (deviceMap.get(t.deviceId)?.name ?? "Unknown device")
// //                 : null,
// //               machineNo: t.deviceId
// //                 ? (deviceMap.get(t.deviceId)?.machineNo ?? null)
// //                 : null,
// //               splits: splits.map((s) => ({
// //                 paymentMode: s.paymentMode,
// //                 amount: s.amount,
// //               })),
// //               isReversed: t.isReversed,
// //               cashierName: t.cashierId
// //                 ? (userMap.get(t.cashierId) ?? "Unknown")
// //                 : "System",
// //               reversal: t.isReversed
// //                 ? {
// //                     reason: t.reversalReason,
// //                     remarks: t.reversalRemarks,
// //                     reversedAt: t.reversedAt,
// //                     reversedByName: t.reversedBy
// //                       ? (userMap.get(t.reversedBy) ?? "Unknown")
// //                       : null,
// //                   }
// //                 : null,
// //             };
// //           }),
// //         );

// //         return {
// //           customerId: g.customerId,
// //           customerName: customer?.name ?? "Unknown",
// //           customerPhone: customer?.phone ?? "—",
// //           cardRfid: activeCard?.rfidUid ?? "—",
// //           cardStatus: activeCard?.status ?? "unassigned",
// //           currentMainBalance: activeCard?.mainBalance ?? "0.00",
// //           currentBonusBalance: activeCard?.bonusBalance ?? "0.00",
// //           currentTicketBalance: activeCard?.ticketBalance ?? 0,
// //           totalRecharged: g.totalRecharged.toFixed(2),
// //           totalSpent: g.totalSpent.toFixed(2),
// //           totalReversed: g.totalReversed.toFixed(2),
// //           totalReissueFees: g.totalReissueFees.toFixed(2),
// //           ticketsWon: g.ticketsWon,
// //           ticketsDeposited: g.ticketsDeposited,
// //           transactionCount: g.transactionCount,
// //           lastActivityAt: g.lastActivityAt,
// //           multipleCardsUsed: cardsTouched.length > 1,
// //           transactions,
// //         };
// //       }),
// //     );

// //     return {
// //       summary: {
// //         totalCustomers: total,
// //         totalRecharged: summaryRecharged.toFixed(2),
// //         totalSpent: summarySpent.toFixed(2),
// //         totalReversed: summaryReversed.toFixed(2),
// //         totalReissueFees: summaryReissueFees.toFixed(2),
// //       },
// //       customers,
// //       pagination: { page, pageSize, total },
// //     };
// //   }
// //   // NEW - Customer Package Report. Full matching set fetched, then
// //   // filtered/paginated in JS (same tradeoff already accepted elsewhere
// //   // in this service) - simpler and correct when a package-type filter
// //   // is applied, since that field lives on the associated Package row,
// //   // not on customer_packages itself.
// //   async getCustomerPackageReport(
// //     creator: CreatorContext,
// //     query: CustomerPackageReportQuery,
// //   ) {
// //     const locationFilter = this.resolveLocationFilter(
// //       creator,
// //       query.locationId,
// //     );
// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);
// //     const page = query.page ?? 1;
// //     const pageSize = query.pageSize ?? 25;

// //     const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
// //     if (locationFilter) where.locationId = locationFilter;

// //     const allRecords = await customerPackageRepository.findAllForReport(
// //       creator.tenantId,
// //       where,
// //     );
// //     const filtered = query.packageType
// //       ? allRecords.filter((r: any) => r.Package?.type === query.packageType)
// //       : allRecords;

// //     const total = filtered.length;
// //     if (total === 0) {
// //       return {
// //         summary: {
// //           totalAssigned: 0,
// //           totalRevenue: "0.00",
// //           totalBonusCredited: "0.00",
// //           byType: {},
// //         },
// //         assignments: [],
// //         pagination: { page, pageSize, total: 0 },
// //       };
// //     }

// //     const sorted = [...filtered].sort(
// //       (a: any, b: any) =>
// //         new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
// //     );
// //     const pageRecords = sorted.slice((page - 1) * pageSize, page * pageSize);

// //     const customerIds = [...new Set(pageRecords.map((r: any) => r.customerId))];
// //     const cardIds = [
// //       ...new Set(pageRecords.map((r: any) => r.cardId).filter(Boolean)),
// //     ];
// //     const staffIds = [
// //       ...new Set(pageRecords.map((r: any) => r.assignedBy).filter(Boolean)),
// //     ];
// //     const locationIds = [...new Set(pageRecords.map((r: any) => r.locationId))];

// //     const [customers, cards, staff, locations] = await Promise.all([
// //       customerIds.length
// //         ? Customer.findAll({ where: { id: customerIds } })
// //         : Promise.resolve([]),
// //       cardIds.length
// //         ? Card.findAll({ where: { id: cardIds } })
// //         : Promise.resolve([]),
// //       staffIds.length
// //         ? User.findAll({ where: { id: staffIds } })
// //         : Promise.resolve([]),
// //       Promise.all(
// //         locationIds.map((id: string) =>
// //           locationRepository.findByIdForTenant(creator.tenantId, id),
// //         ),
// //       ),
// //     ]);
// //     const customerMap = new Map(customers.map((c) => [c.id, c]));
// //     const cardMap = new Map(cards.map((c) => [c.id, c]));
// //     const staffMap = new Map(staff.map((u) => [u.id, u.name]));
// //     const locationMap = new Map(
// //       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
// //     );

// //     const assignments = pageRecords.map((r: any) => ({
// //       id: r.id,
// //       createdAt: r.createdAt,
// //       packageName: r.Package?.name ?? "Unknown",
// //       packageType: r.Package?.type ?? "other",
// //       customerName: customerMap.get(r.customerId)?.name ?? "Unknown",
// //       customerPhone: customerMap.get(r.customerId)?.phone ?? "—",
// //       cardRfid: r.cardId ? (cardMap.get(r.cardId)?.rfidUid ?? "—") : "—",
// //       locationName: locationMap.get(r.locationId) ?? "—",
// //       assignedByName: r.assignedBy
// //         ? (staffMap.get(r.assignedBy) ?? "Unknown")
// //         : "System",
// //       amountPaid: r.amountPaid,
// //       bonusCredited: r.bonusCredited,
// //       guestCount: r.guestCount,
// //       durationHours: r.durationHours,
// //       expiresAt: r.expiresAt,
// //       status: r.status,
// //     }));

// //     let totalRevenue = 0,
// //       totalBonus = 0;
// //     const byType: Record<string, { count: number; revenue: number }> = {};
// //     for (const r of filtered as any[]) {
// //       totalRevenue += parseFloat(r.amountPaid || "0");
// //       totalBonus += parseFloat(r.bonusCredited || "0");
// //       const type = r.Package?.type ?? "other";
// //       if (!byType[type]) byType[type] = { count: 0, revenue: 0 };
// //       byType[type].count += 1;
// //       byType[type].revenue += parseFloat(r.amountPaid || "0");
// //     }
// //     const byTypeFormatted = Object.fromEntries(
// //       Object.entries(byType).map(([k, v]) => [
// //         k,
// //         { count: v.count, revenue: v.revenue.toFixed(2) },
// //       ]),
// //     );

// //     return {
// //       summary: {
// //         totalAssigned: total,
// //         totalRevenue: totalRevenue.toFixed(2),
// //         totalBonusCredited: totalBonus.toFixed(2),
// //         byType: byTypeFormatted,
// //       },
// //       assignments,
// //       pagination: { page, pageSize, total },
// //     };
// //   }

// //   // NEW - shows the full ticket story in one place: tickets credited
// //   // (won on the machines, tap-to-add) AND tickets redeemed (spent at
// //   // the prize counter). For every redeem row, resolves referenceId
// //   // ("redemption-{id}") back to the real RedemptionItem rows, the
// //   // same "follow the reference back to a real row" technique
// //   // getLostCardReport already uses for feeTransactionId - so this
// //   // shows the ACTUAL prizes given out, not just a ticket count.
// //   async getTokenRedeemReport(
// //     creator: CreatorContext,
// //     query: TokenRedeemReportQuery,
// //   ) {
// //     const locationFilter = this.resolveLocationFilter(
// //       creator,
// //       query.locationId,
// //     );

// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);
// //     const page = query.page ?? 1;
// //     const pageSize = query.pageSize ?? 50;

// //     const where: any = {
// //       type:
// //         query.direction === "credit"
// //           ? "ticket_credit"
// //           : query.direction === "redeem"
// //             ? "ticket_redeem"
// //             : { [Op.in]: ["ticket_credit", "ticket_redeem"] },
// //       createdAt: { [Op.between]: [startDate, endDate] },
// //     };
// //     if (locationFilter) where.locationId = locationFilter;

// //     const [rows, total] = await Promise.all([
// //       walletTransactionRepository.findForReport(
// //         creator.tenantId,
// //         where,
// //         pageSize,
// //         (page - 1) * pageSize,
// //       ),
// //       walletTransactionRepository.countForReport(creator.tenantId, where),
// //     ]);

// //     const cardIds = [...new Set(rows.map((r) => r.cardId))];
// //     const cards = cardIds.length
// //       ? await Card.findAll({ where: { id: cardIds } })
// //       : [];
// //     const cardMap = new Map(cards.map((c) => [c.id, c]));

// //     const customerIds = [
// //       ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
// //     ] as string[];
// //     const customers = customerIds.length
// //       ? await Customer.findAll({ where: { id: customerIds } })
// //       : [];
// //     const customerMap = new Map(customers.map((c) => [c.id, c]));

// //     const locationIds = [...new Set(rows.map((r) => r.locationId))];
// //     const locations = await Promise.all(
// //       locationIds.map((id) =>
// //         locationRepository.findByIdForTenant(creator.tenantId, id),
// //       ),
// //     );
// //     const locationMap = new Map(
// //       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
// //     );

// //     const staffIds = [
// //       ...new Set(rows.map((r) => r.cashierId).filter(Boolean)),
// //     ] as string[];
// //     const users = staffIds.length
// //       ? await User.findAll({ where: { id: staffIds } })
// //       : [];
// //     const userMap = new Map(users.map((u) => [u.id, u.name]));

// //     const redemptionIds = rows
// //       .filter((r) => r.type === "ticket_redeem")
// //       .map((r) => r.referenceId.replace("redemption-", ""));
// //     const redemptionItems = redemptionIds.length
// //       ? await RedemptionItem.findAll({
// //           where: { redemptionId: { [Op.in]: redemptionIds } },
// //         })
// //       : [];
// //     const itemsByRedemptionId = new Map<string, any[]>();
// //     for (const item of redemptionItems as any[]) {
// //       const list = itemsByRedemptionId.get(item.redemptionId) ?? [];
// //       list.push(item);
// //       itemsByRedemptionId.set(item.redemptionId, list);
// //     }

// //     const detailedRows = rows.map((r) => {
// //       const card = cardMap.get(r.cardId);
// //       const customer = card?.customerId
// //         ? customerMap.get(card.customerId)
// //         : null;
// //       const redemptionId =
// //         r.type === "ticket_redeem"
// //           ? r.referenceId.replace("redemption-", "")
// //           : null;
// //       const prizes = redemptionId
// //         ? (itemsByRedemptionId.get(redemptionId) ?? []).map((i: any) => ({
// //             prizeName: i.prizeName,
// //             qty: i.qty,
// //             ticketCost: i.ticketCost,
// //           }))
// //         : [];

// //       return {
// //         id: r.id,
// //         createdAt: r.createdAt,
// //         type: r.type,
// //         amountTickets: r.amountTickets,
// //         balanceAfterTickets: r.balanceAfterTickets,
// //         customerId: customer?.id ?? null,
// //         customerName: customer?.name ?? "—",
// //         customerPhone: customer?.phone ?? "—",
// //         cardId: card?.id ?? null,
// //         rfidUid: card?.rfidUid ?? "—",
// //         locationName: locationMap.get(r.locationId) ?? "—",
// //         staffName: r.cashierId
// //           ? (userMap.get(r.cashierId) ?? "Unknown")
// //           : "System",
// //         prizes,
// //       };
// //     });

// //     const allMatching = await walletTransactionRepository.findAllForReport(
// //       creator.tenantId,
// //       where,
// //     );
// //     const totalCredited = allMatching
// //       .filter((r) => r.type === "ticket_credit")
// //       .reduce((sum, r) => sum + r.amountTickets, 0);
// //     const totalRedeemed = allMatching
// //       .filter((r) => r.type === "ticket_redeem")
// //       .reduce((sum, r) => sum + r.amountTickets, 0);

// //     return {
// //       summary: {
// //         totalCredited,
// //         totalRedeemed,
// //         netTickets: totalCredited - totalRedeemed,
// //         transactionCount: allMatching.length,
// //       },
// //       transactions: detailedRows,
// //       pagination: { page, pageSize, total },
// //     };
// //   }

// //   // NEW - shows BOTH halves of direct selling in one report: a prize
// //   // handed over for cash instead of tickets, and a plain inventory
// //   // item sold outright. Summary breaks revenue down by which of the
// //   // two it actually came from, since that's what tells a manager
// //   // whether this feature is mostly saving lost redemption sales,
// //   // mostly moving inventory, or a genuine mix.
// //   async getDirectSaleReport(
// //     creator: CreatorContext,
// //     query: DirectSaleReportQuery,
// //   ) {
// //     const locationFilter = this.resolveLocationFilter(
// //       creator,
// //       query.locationId,
// //     );

// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);
// //     const page = query.page ?? 1;
// //     const pageSize = query.pageSize ?? 50;

// //     const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
// //     if (locationFilter) where.locationId = locationFilter;
// //     if (query.paymentMode) where.paymentMode = query.paymentMode;

// //     const itemInclude: any = { model: DirectSaleItem };
// //     if (query.source === "prize") {
// //       itemInclude.where = { prizeId: { [Op.ne]: null } };
// //       itemInclude.required = true;
// //     } else if (query.source === "inventory") {
// //       itemInclude.where = { inventoryItemId: { [Op.ne]: null } };
// //       itemInclude.required = true;
// //     }

// //     const [rows, total] = await Promise.all([
// //       // FIXED - same typing gap as the count() call below: distinct
// //       // is a valid Sequelize findAll() option at runtime, but this
// //       // model's generated FindOptions type doesn't include it either.
// //       DirectSale.findAll({
// //         where,
// //         include: [itemInclude],
// //         order: [["createdAt", "DESC"]],
// //         limit: pageSize,
// //         offset: (page - 1) * pageSize,
// //         distinct: true,
// //       } as any),
// //       // FIXED - distinct/col are valid Sequelize count() options at
// //       // runtime, but this model's generated TypeScript typings
// //       // (InferAttributes-based) don't include them in the count-
// //       // specific options type, causing a compile error. Same "cast
// //       // past a typing gap Sequelize itself doesn't fully cover"
// //       // pattern already used elsewhere in this codebase.
// //       DirectSale.count({
// //         where,
// //         include: query.source ? [{ ...itemInclude, attributes: [] }] : [],
// //         distinct: true,
// //         col: "id",
// //       } as any),
// //     ]);

// //     const customerIds = [
// //       ...new Set(rows.map((r: any) => r.customerId).filter(Boolean)),
// //     ] as string[];
// //     const customers = customerIds.length
// //       ? await Customer.findAll({ where: { id: customerIds } })
// //       : [];
// //     const customerMap = new Map(customers.map((c) => [c.id, c]));

// //     const cashierIds = [
// //       ...new Set(rows.map((r: any) => r.cashierId)),
// //     ] as string[];
// //     const users = cashierIds.length
// //       ? await User.findAll({ where: { id: cashierIds } })
// //       : [];
// //     const userMap = new Map(users.map((u) => [u.id, u.name]));

// //     const locationIds = [...new Set(rows.map((r: any) => r.locationId))];
// //     const locations = await Promise.all(
// //       locationIds.map((id) =>
// //         locationRepository.findByIdForTenant(creator.tenantId, id),
// //       ),
// //     );
// //     const locationMap = new Map(
// //       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
// //     );

// //     const detailedRows = rows.map((r: any) => {
// //       const customer = r.customerId ? customerMap.get(r.customerId) : null;
// //       const items = (r.DirectSaleItems ?? []).map((i: any) => ({
// //         itemName: i.itemName,
// //         source: i.prizeId ? "prize" : "inventory",
// //         qty: i.qty,
// //         unitPrice: i.unitPrice,
// //         lineTotal: i.lineTotal,
// //       }));
// //       return {
// //         id: r.id,
// //         createdAt: r.createdAt,
// //         totalAmount: r.totalAmount,
// //         paymentMode: r.paymentMode,
// //         // Set only when the mode was corrected after the sale.
// //         originalPaymentMode: r.originalPaymentMode ?? null,
// //         paymentModeEditedAt: r.paymentModeEditedAt ?? null,
// //         paymentModeEditReason: r.paymentModeEditReason ?? null,
// //         locationId: r.locationId,
// //         receiptNumber: r.receiptNumber,
// //         notes: r.notes,
// //         customerId: r.customerId,
// //         customerName: customer?.name ?? null,
// //         customerPhone: customer?.phone ?? null,
// //         locationName: locationMap.get(r.locationId) ?? "—",
// //         cashierName: userMap.get(r.cashierId) ?? "Unknown",
// //         items,
// //       };
// //     });

// //     const allMatching = await DirectSale.findAll({
// //       where,
// //       include: [
// //         query.source
// //           ? { model: DirectSaleItem, where: itemInclude.where, required: true }
// //           : { model: DirectSaleItem },
// //       ],
// //     });

// //     let prizeRevenue = 0;
// //     let inventoryRevenue = 0;
// //     for (const sale of allMatching as any[]) {
// //       for (const item of sale.DirectSaleItems ?? []) {
// //         const lineTotal = parseFloat(item.lineTotal);
// //         if (item.prizeId) prizeRevenue += lineTotal;
// //         else inventoryRevenue += lineTotal;
// //       }
// //     }
// //     const totalRevenue = allMatching.reduce(
// //       (sum, r: any) => sum + parseFloat(r.totalAmount),
// //       0,
// //     );

// //     return {
// //       summary: {
// //         saleCount: allMatching.length,
// //         totalRevenue: totalRevenue.toFixed(2),
// //         prizeRevenue: prizeRevenue.toFixed(2),
// //         inventoryRevenue: inventoryRevenue.toFixed(2),
// //         averageSale:
// //           allMatching.length > 0
// //             ? (totalRevenue / allMatching.length).toFixed(2)
// //             : "0.00",
// //       },
// //       sales: detailedRows,
// //       pagination: { page, pageSize, total },
// //     };
// //   }
// //   // NEW - Card Reversal Report. Every transaction that has EVER been
// //   // reversed, filtered by when the reversal itself happened
// //   // (reversedAt), not when the original transaction happened - this
// //   // is an audit trail of reversal ACTIVITY in the selected range, not
// //   // "transactions from this range that later got reversed." Reuses
// //   // walletTransactionRepository's generic report helpers, same as
// //   // getPaymentReport above.
// //   async getCardReversalReport(
// //     creator: CreatorContext,
// //     query: CardReversalReportQuery,
// //   ) {
// //     const locationFilter = this.resolveLocationFilter(
// //       creator,
// //       query.locationId,
// //     );

// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);
// //     const page = query.page ?? 1;
// //     const pageSize = query.pageSize ?? 50;

// //     const where: any = {
// //       isReversed: true,
// //       reversedAt: { [Op.between]: [startDate, endDate] },
// //     };
// //     if (locationFilter) where.locationId = locationFilter;
// //     if (query.reason) where.reversalReason = query.reason;
// //     if (query.reversedBy) where.reversedBy = query.reversedBy;

// //     const [rows, total] = await Promise.all([
// //       walletTransactionRepository.findForReport(
// //         creator.tenantId,
// //         where,
// //         pageSize,
// //         (page - 1) * pageSize,
// //       ),
// //       walletTransactionRepository.countForReport(creator.tenantId, where),
// //     ]);

// //     const cardIds = [...new Set(rows.map((r) => r.cardId))];
// //     const cards = cardIds.length
// //       ? await Card.findAll({ where: { id: cardIds } })
// //       : [];
// //     const cardMap = new Map(cards.map((c) => [c.id, c]));

// //     const customerIds = [
// //       ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
// //     ] as string[];
// //     const customers = customerIds.length
// //       ? await Customer.findAll({ where: { id: customerIds } })
// //       : [];
// //     const customerMap = new Map(customers.map((c) => [c.id, c]));

// //     const deviceIds = [
// //       ...new Set(rows.map((r: any) => r.deviceId).filter(Boolean)),
// //     ] as string[];
// //     const devices = deviceIds.length
// //       ? await Device.findAll({
// //           where: { id: deviceIds },
// //           attributes: ["id", "name", "machineNo"],
// //         })
// //       : [];
// //     const deviceMap = new Map(devices.map((d) => [d.id, d]));

// //     const reversedByIds = [
// //       ...new Set(rows.map((r: any) => r.reversedBy).filter(Boolean)),
// //     ] as string[];
// //     const users = reversedByIds.length
// //       ? await User.findAll({ where: { id: reversedByIds } })
// //       : [];
// //     const userMap = new Map(users.map((u) => [u.id, u.name]));

// //     const locationIds = [...new Set(rows.map((r) => r.locationId))];
// //     const locations = await Promise.all(
// //       locationIds.map((id) =>
// //         locationRepository.findByIdForTenant(creator.tenantId, id),
// //       ),
// //     );
// //     const locationMap = new Map(
// //       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
// //     );

// //     const detailedRows = rows.map((r: any) => {
// //       const card = cardMap.get(r.cardId);
// //       const customer = card?.customerId
// //         ? customerMap.get(card.customerId)
// //         : null;
// //       const device = r.deviceId ? deviceMap.get(r.deviceId) : null;
// //       return {
// //         id: r.id,
// //         originalType: r.type,
// //         createdAt: r.createdAt,
// //         finalAmount: r.finalAmount,
// //         amountMain: r.amountMain,
// //         amountBonus: r.amountBonus,
// //         amountTickets: r.amountTickets,
// //         cardRfid: card?.rfidUid ?? "—",
// //         customerName: customer?.name ?? "Unknown",
// //         customerPhone: customer?.phone ?? "—",
// //         deviceName: device?.name ?? null,
// //         machineNo: device?.machineNo ?? null,
// //         locationName: locationMap.get(r.locationId) ?? "—",
// //         reversalReason: r.reversalReason,
// //         reversalRemarks: r.reversalRemarks,
// //         reversedAt: r.reversedAt,
// //         reversedByName: r.reversedBy
// //           ? (userMap.get(r.reversedBy) ?? "Unknown")
// //           : "Unknown",
// //       };
// //     });

// //     // Summary reflects the FULL filtered range, same pattern every
// //     // other report in this file follows.
// //     const allMatching = await walletTransactionRepository.findAllForReport(
// //       creator.tenantId,
// //       where,
// //     );
// //     const byReason: Record<string, number> = {
// //       wrong_package: 0,
// //       cashier_error: 0,
// //       customer_changed_mind: 0,
// //       duplicate_charge: 0,
// //       other: 0,
// //     };
// //     let totalAmountReversed = 0;
// //     const byStaffCount = new Map<string, number>();
// //     for (const t of allMatching as any[]) {
// //       const reason = t.reversalReason ?? "other";
// //       byReason[reason] = (byReason[reason] ?? 0) + 1;
// //       totalAmountReversed += parseFloat(t.finalAmount || "0");
// //       if (t.reversedBy) {
// //         byStaffCount.set(
// //           t.reversedBy,
// //           (byStaffCount.get(t.reversedBy) ?? 0) + 1,
// //         );
// //       }
// //     }
// //     const staffIdsForSummary = [...byStaffCount.keys()];
// //     const staffUsers = staffIdsForSummary.length
// //       ? await User.findAll({ where: { id: staffIdsForSummary } })
// //       : [];
// //     const staffNameMap = new Map(staffUsers.map((u) => [u.id, u.name]));
// //     const byStaff = [...byStaffCount.entries()]
// //       .map(([id, count]) => ({
// //         staffId: id,
// //         staffName: staffNameMap.get(id) ?? "Unknown",
// //         count,
// //       }))
// //       .sort((a, b) => b.count - a.count);

// //     return {
// //       summary: {
// //         totalReversals: allMatching.length,
// //         totalAmountReversed: totalAmountReversed.toFixed(2),
// //         byReason,
// //         byStaff,
// //       },
// //       reversals: detailedRows,
// //       pagination: { page, pageSize, total },
// //     };
// //   }
// //   // NEW - VIP Customer Report. Every customer currently flagged
// //   // isVip: true (set by evaluateVipStatusWithinTransaction whenever a
// //   // single recharge crosses the branch's vipThreshold), with their
// //   // spending pattern over the selected date range. Location scoping
// //   // filters WHICH customers show up (their registered branch), not
// //   // which transactions count - a VIP customer's activity across any
// //   // branch they've played at still shows in their own row.
// //   async getVipCustomerReport(
// //     creator: CreatorContext,
// //     query: VipCustomerReportQuery,
// //   ) {
// //     const locationFilter = this.resolveLocationFilter(
// //       creator,
// //       query.locationId,
// //     );
// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);
// //     const page = query.page ?? 1;
// //     const pageSize = query.pageSize ?? 25;

// //     const customerWhere: any = { tenantId: creator.tenantId, isVip: true };
// //     if (locationFilter) customerWhere.locationId = { [Op.in]: locationFilter };

// //     let vipCustomers = await Customer.findAll({ where: customerWhere });

// //     if (query.search) {
// //       const term = query.search.toLowerCase();
// //       vipCustomers = vipCustomers.filter(
// //         (c) =>
// //           (c.name ?? "").toLowerCase().includes(term) ||
// //           (c.phone ?? "").includes(term),
// //       );
// //     }

// //     const total = vipCustomers.length;
// //     if (total === 0) {
// //       return {
// //         summary: {
// //           totalVipCustomers: 0,
// //           totalRechargedInRange: "0.00",
// //           totalSpentInRange: "0.00",
// //         },
// //         customers: [],
// //         pagination: { page, pageSize, total: 0 },
// //       };
// //     }

// //     const sorted = [...vipCustomers].sort((a, b) =>
// //       (a.name ?? "").localeCompare(b.name ?? ""),
// //     );
// //     const pageCustomers = sorted.slice((page - 1) * pageSize, page * pageSize);
// //     const pageCustomerIds = pageCustomers.map((c) => c.id);

// //     const cards = await Card.findAll({
// //       where: { customerId: { [Op.in]: pageCustomerIds } },
// //     });
// //     const cardIds = cards.map((c) => c.id);
// //     const cardsByCustomer = new Map<string, any[]>();
// //     for (const c of cards) {
// //       if (!c.customerId) continue;
// //       const list = cardsByCustomer.get(c.customerId) ?? [];
// //       list.push(c);
// //       cardsByCustomer.set(c.customerId, list);
// //     }

// //     const txWhere: any = {
// //       cardId: { [Op.in]: cardIds },
// //       createdAt: { [Op.between]: [startDate, endDate] },
// //     };
// //     const txs = cardIds.length
// //       ? await walletTransactionRepository.findAllForReport(
// //           creator.tenantId,
// //           txWhere,
// //         )
// //       : [];
// //     const txsByCard = new Map<string, any[]>();
// //     for (const t of txs) {
// //       const list = txsByCard.get(t.cardId) ?? [];
// //       list.push(t);
// //       txsByCard.set(t.cardId, list);
// //     }

// //     const locationIds = [
// //       ...new Set(pageCustomers.map((c) => c.locationId).filter(Boolean)),
// //     ] as string[];
// //     const locations = await Promise.all(
// //       locationIds.map((id) =>
// //         locationRepository.findByIdForTenant(creator.tenantId, id),
// //       ),
// //     );
// //     const locationMap = new Map(
// //       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
// //     );

// //     let summaryRecharged = 0;
// //     let summarySpent = 0;

// //     const customersResult = pageCustomers
// //       .map((c) => {
// //         const myCards = cardsByCustomer.get(c.id) ?? [];
// //         const activeCard =
// //           myCards.find((cc) => cc.status === "active") ??
// //           myCards[myCards.length - 1];

// //         let recharged = 0;
// //         let spent = 0;
// //         let lastActivityAt: Date | null = null;
// //         for (const card of myCards) {
// //           const cardTxs = txsByCard.get(card.id) ?? [];
// //           for (const t of cardTxs) {
// //             const amt = parseFloat(t.finalAmount || "0");
// //             if (t.type === "recharge") recharged += amt;
// //             else if (t.type === "deduct") spent += amt;
// //             if (
// //               !lastActivityAt ||
// //               new Date(t.createdAt) > new Date(lastActivityAt)
// //             ) {
// //               lastActivityAt = t.createdAt;
// //             }
// //           }
// //         }
// //         summaryRecharged += recharged;
// //         summarySpent += spent;

// //         return {
// //           customerId: c.id,
// //           customerName: c.name,
// //           customerPhone: c.phone,
// //           locationName: c.locationId
// //             ? (locationMap.get(c.locationId) ?? "—")
// //             : "—",
// //           cardRfid: activeCard?.rfidUid ?? "—",
// //           currentMainBalance: activeCard?.mainBalance ?? "0.00",
// //           currentBonusBalance: activeCard?.bonusBalance ?? "0.00",
// //           currentTicketBalance: activeCard?.ticketBalance ?? 0,
// //           totalRechargedInRange: recharged.toFixed(2),
// //           totalSpentInRange: spent.toFixed(2),
// //           lastActivityAt,
// //         };
// //       })
// //       .sort(
// //         (a, b) => Number(b.totalSpentInRange) - Number(a.totalSpentInRange),
// //       );

// //     return {
// //       summary: {
// //         totalVipCustomers: total,
// //         totalRechargedInRange: summaryRecharged.toFixed(2),
// //         totalSpentInRange: summarySpent.toFixed(2),
// //       },
// //       customers: customersResult,
// //       pagination: { page, pageSize, total },
// //     };
// //   }
// //   // NEW - Peak Hours Report. Groups every paid play by the hour of
// //   // day it happened in, answering "when is the floor busiest" for
// //   // staffing decisions. Scoped to type: "deduct" only (a play), not
// //   // recharges/reversals - "when are people playing" is a different
// //   // question from "when do we collect payments."
// //   async getPeakHoursReport(
// //     creator: CreatorContext,
// //     query: { startDate: string; endDate: string; locationId?: string },
// //   ) {
// //     const locationFilter = this.resolveLocationFilter(
// //       creator,
// //       query.locationId,
// //     );
// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);

// //     const where: any = {
// //       type: "deduct",
// //       createdAt: { [Op.between]: [startDate, endDate] },
// //     };
// //     if (locationFilter) where.locationId = locationFilter;

// //     const txs = await walletTransactionRepository.findAllForReport(
// //       creator.tenantId,
// //       where,
// //     );

// //     // 24 buckets, one per hour of day (0-23), aggregated across every
// //     // day in the range - "6 PM is busy" regardless of which specific
// //     // date it fell on.
// //     const hourly = Array.from({ length: 24 }, (_, hour) => ({
// //       hour,
// //       totalPlays: 0,
// //       totalRevenue: 0,
// //     }));

// //     for (const t of txs as any[]) {
// //       // FIXED - was `new Date(t.createdAt).getHours()`, which reads
// //       // the hour in the SERVER's own timezone (UTC on Railway), not
// //       // IST - a 9 PM IST sale was bucketed as 3 PM, and anything in
// //       // the first ~5.5 hours of the IST day rolled onto the wrong
// //       // hour-of-day bucket entirely. istHour (date.util.ts) is the
// //       // correct, IST-aware equivalent.
// //       const hour = istHour(new Date(t.createdAt));
// //       hourly[hour].totalPlays += 1;
// //       hourly[hour].totalRevenue += parseFloat(t.finalAmount || "0");
// //     }

// //     const formatted = hourly.map((h) => ({
// //       hour: h.hour,
// //       label: this.formatHourLabel(h.hour),
// //       totalPlays: h.totalPlays,
// //       totalRevenue: Number(h.totalRevenue.toFixed(2)),
// //     }));

// //     const peakHour = [...formatted].sort(
// //       (a, b) => b.totalPlays - a.totalPlays,
// //     )[0];

// //     // Also break down by day-of-week (0=Sunday...6=Saturday) - useful
// //     // for "are weekends busier than weekdays" at a glance, without a
// //     // separate endpoint.
// //     const dayOfWeek = Array.from({ length: 7 }, (_, day) => ({
// //       day,
// //       label: [
// //         "Sunday",
// //         "Monday",
// //         "Tuesday",
// //         "Wednesday",
// //         "Thursday",
// //         "Friday",
// //         "Saturday",
// //       ][day],
// //       totalPlays: 0,
// //       totalRevenue: 0,
// //     }));
// //     for (const t of txs as any[]) {
// //       // FIXED - was `new Date(t.createdAt).getDay()`, same UTC-vs-IST
// //       // bug as the hourly bucketing above: a 1 AM IST Tuesday
// //       // transaction is 7:30 PM UTC Monday, so getDay() was silently
// //       // attributing early-morning sales to the PREVIOUS calendar day.
// //       const day = istDayOfWeek(new Date(t.createdAt));
// //       dayOfWeek[day].totalPlays += 1;
// //       dayOfWeek[day].totalRevenue += parseFloat(t.finalAmount || "0");
// //     }
// //     const dayOfWeekFormatted = dayOfWeek.map((d) => ({
// //       ...d,
// //       totalRevenue: Number(d.totalRevenue.toFixed(2)),
// //     }));

// //     return {
// //       summary: {
// //         totalPlays: txs.length,
// //         totalRevenue: Number(
// //           (txs as any[])
// //             .reduce((sum, t) => sum + parseFloat(t.finalAmount || "0"), 0)
// //             .toFixed(2),
// //         ),
// //         peakHour: peakHour
// //           ? { label: peakHour.label, totalPlays: peakHour.totalPlays }
// //           : null,
// //       },
// //       hourly: formatted,
// //       dayOfWeek: dayOfWeekFormatted,
// //     };
// //   }

// //   private formatHourLabel(hour: number): string {
// //     const period = hour < 12 ? "AM" : "PM";
// //     const display = hour % 12 === 0 ? 12 : hour % 12;
// //     return `${display} ${period}`;
// //   }
// //   // NEW - Staff Performance Report. Aggregates every staff-initiated
// //   // transaction (cashierId present - excludes system-generated
// //   // "deduct" rows from device taps, which have no cashier) by who
// //   // processed it. Pagination is over the STAFF list, not raw
// //   // transactions - same reasoning as Game Report's per-device
// //   // pagination: the aggregated array is bounded by staff count (tens,
// //   // not thousands), so slicing in memory after one query is both
// //   // correct and cheap.
// //   async getStaffPerformanceReport(
// //     creator: CreatorContext,
// //     query: StaffPerformanceReportQuery,
// //   ) {
// //     const locationFilter = this.resolveLocationFilter(
// //       creator,
// //       query.locationId,
// //     );
// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);
// //     const page = query.page ?? 1;
// //     const pageSize = query.pageSize ?? 25;

// //     const emptyResult = {
// //       summary: { totalStaff: 0, totalCollection: "0.00", totalTransactions: 0 },
// //       staff: [] as any[],
// //       pagination: { total: 0, page, pageSize, totalPages: 1 },
// //     };

// //     const where: any = {
// //       cashierId: { [Op.ne]: null },
// //       createdAt: { [Op.between]: [startDate, endDate] },
// //     };
// //     if (locationFilter) where.locationId = locationFilter;

// //     const txs = await walletTransactionRepository.findAllForReport(
// //       creator.tenantId,
// //       where,
// //     );

// //     // Separately fetch reversals PERFORMED by staff in this range -
// //     // a different action (reversedBy) from the transactions above
// //     // (cashierId), so it needs its own query rather than being
// //     // folded into the same where clause.
// //     const reversalWhere: any = {
// //       isReversed: true,
// //       reversedBy: { [Op.ne]: null },
// //       reversedAt: { [Op.between]: [startDate, endDate] },
// //     };
// //     if (locationFilter) reversalWhere.locationId = locationFilter;
// //     const reversalTxs = await walletTransactionRepository.findAllForReport(
// //       creator.tenantId,
// //       reversalWhere,
// //     );

// //     if (txs.length === 0 && reversalTxs.length === 0) return emptyResult;

// //     const groups = new Map<string, any>();
// //     const ensureGroup = (staffId: string, fallbackDate: Date) => {
// //       if (!groups.has(staffId)) {
// //         groups.set(staffId, {
// //           staffId,
// //           transactionCount: 0,
// //           totalCollection: 0,
// //           rechargeCount: 0,
// //           rechargeAmount: 0,
// //           reissueCount: 0,
// //           reissueFeeAmount: 0,
// //           ticketsAdded: 0,
// //           reversalsPerformed: 0,
// //           lastActivityAt: fallbackDate,
// //         });
// //       }
// //       return groups.get(staffId);
// //     };

// //     for (const t of txs as any[]) {
// //       const g = ensureGroup(t.cashierId, t.createdAt);
// //       g.transactionCount += 1;
// //       const amt = parseFloat(t.finalAmount || "0");
// //       if (new Date(t.createdAt) > new Date(g.lastActivityAt)) {
// //         g.lastActivityAt = t.createdAt;
// //       }
// //       if (t.type === "recharge") {
// //         g.rechargeCount += 1;
// //         g.rechargeAmount += amt;
// //         g.totalCollection += amt;
// //       } else if (t.type === "reissue_fee") {
// //         g.reissueCount += 1;
// //         g.reissueFeeAmount += amt;
// //         g.totalCollection += amt;
// //       } else if (t.type === "ticket_credit") {
// //         g.ticketsAdded += t.amountTickets || 0;
// //       }
// //     }

// //     for (const t of reversalTxs as any[]) {
// //       const g = ensureGroup(t.reversedBy, t.reversedAt);
// //       g.reversalsPerformed += 1;
// //       if (new Date(t.reversedAt) > new Date(g.lastActivityAt)) {
// //         g.lastActivityAt = t.reversedAt;
// //       }
// //     }

// //     const staffIds = [...groups.keys()];
// //     const users = staffIds.length
// //       ? await User.findAll({ where: { id: staffIds } })
// //       : [];
// //     const userMap = new Map(users.map((u) => [u.id, u.name]));

// //     const allStaff = [...groups.values()]
// //       .map((g) => ({
// //         staffId: g.staffId,
// //         staffName: userMap.get(g.staffId) ?? "Unknown",
// //         transactionCount: g.transactionCount,
// //         totalCollection: Number(g.totalCollection.toFixed(2)),
// //         rechargeCount: g.rechargeCount,
// //         rechargeAmount: Number(g.rechargeAmount.toFixed(2)),
// //         reissueCount: g.reissueCount,
// //         reissueFeeAmount: Number(g.reissueFeeAmount.toFixed(2)),
// //         ticketsAdded: g.ticketsAdded,
// //         reversalsPerformed: g.reversalsPerformed,
// //         lastActivityAt: g.lastActivityAt,
// //       }))
// //       .sort((a, b) => b.totalCollection - a.totalCollection);

// //     const total = allStaff.length;
// //     const totalPages = Math.max(1, Math.ceil(total / pageSize));
// //     const staff = allStaff.slice((page - 1) * pageSize, page * pageSize);

// //     return {
// //       summary: {
// //         totalStaff: allStaff.length,
// //         totalCollection: allStaff
// //           .reduce((sum, s) => sum + s.totalCollection, 0)
// //           .toFixed(2),
// //         totalTransactions: allStaff.reduce(
// //           (sum, s) => sum + s.transactionCount,
// //           0,
// //         ),
// //       },
// //       staff,
// //       pagination: { total, page, pageSize, totalPages },
// //     };
// //   }

// //   // NEW - Branch Comparison Report. Every branch the caller can see
// //   // (all branches tenant-wide for tenant_super_admin, only their
// //   // assigned branches for location_admin), WITH zero-activity
// //   // branches still included - a branch that genuinely had no plays
// //   // this range is itself a useful signal, not something to silently
// //   // omit from the comparison. Pagination is over the branch list,
// //   // which for any real tenant is small (tens at most).
// //   async getBranchComparisonReport(
// //     creator: CreatorContext,
// //     query: BranchComparisonReportQuery,
// //   ) {
// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);
// //     const page = query.page ?? 1;
// //     const pageSize = query.pageSize ?? 25;

// //     const locationWhere: any = { tenantId: creator.tenantId };
// //     if (creator.role !== "tenant_super_admin") {
// //       locationWhere.id = { [Op.in]: creator.locationIds };
// //     }
// //     const allLocations = await Location.findAll({ where: locationWhere });

// //     if (allLocations.length === 0) {
// //       return {
// //         summary: { totalBranches: 0, totalRevenue: "0.00", totalPlays: 0 },
// //         branches: [],
// //         pagination: { total: 0, page, pageSize, totalPages: 1 },
// //       };
// //     }

// //     const locationIds = allLocations.map((l) => l.id);
// //     const where: any = {
// //       locationId: { [Op.in]: locationIds },
// //       createdAt: { [Op.between]: [startDate, endDate] },
// //     };
// //     const txs = await walletTransactionRepository.findAllForReport(
// //       creator.tenantId,
// //       where,
// //     );

// //     const stats = new Map<
// //       string,
// //       {
// //         totalPlays: number;
// //         totalRevenue: number;
// //         totalRecharged: number;
// //         uniqueCustomers: Set<string>;
// //       }
// //     >();
// //     for (const loc of allLocations) {
// //       stats.set(loc.id, {
// //         totalPlays: 0,
// //         totalRevenue: 0,
// //         totalRecharged: 0,
// //         uniqueCustomers: new Set(),
// //       });
// //     }
// //     for (const t of txs as any[]) {
// //       const s = stats.get(t.locationId);
// //       if (!s) continue;
// //       const amt = parseFloat(t.finalAmount || "0");
// //       if (t.type === "deduct") {
// //         s.totalPlays += 1;
// //         s.totalRevenue += amt;
// //         s.uniqueCustomers.add(t.cardId);
// //       } else if (t.type === "recharge") {
// //         s.totalRecharged += amt;
// //       }
// //     }

// //     const allBranches = allLocations
// //       .map((loc) => {
// //         const s = stats.get(loc.id)!;
// //         return {
// //           locationId: loc.id,
// //           locationName: loc.name,
// //           totalPlays: s.totalPlays,
// //           totalRevenue: Number(s.totalRevenue.toFixed(2)),
// //           totalRecharged: Number(s.totalRecharged.toFixed(2)),
// //           uniqueCustomers: s.uniqueCustomers.size,
// //         };
// //       })
// //       .sort((a, b) => b.totalRevenue - a.totalRevenue);

// //     const total = allBranches.length;
// //     const totalPages = Math.max(1, Math.ceil(total / pageSize));
// //     const branches = allBranches.slice((page - 1) * pageSize, page * pageSize);

// //     return {
// //       summary: {
// //         totalBranches: allBranches.length,
// //         totalRevenue: allBranches
// //           .reduce((sum, b) => sum + b.totalRevenue, 0)
// //           .toFixed(2),
// //         totalPlays: allBranches.reduce((sum, b) => sum + b.totalPlays, 0),
// //       },
// //       branches,
// //       pagination: { total, page, pageSize, totalPages },
// //     };
// //   }

// //   // NEW - New vs Returning Customer Report. "New" means the
// //   // customer's OWN account was created within the selected date
// //   // range (Customer.createdAt) - not their first transaction, since
// //   // a customer can be registered without immediately playing.
// //   // "Returning" means they transacted in this range but their
// //   // account predates it. This deliberately does NOT require a
// //   // transaction to count as "new" - a walk-in who registers but
// //   // hasn't recharged yet is still a genuinely new customer for
// //   // growth-tracking purposes.
// //   async getNewVsReturningReport(
// //     creator: CreatorContext,
// //     query: NewVsReturningReportQuery,
// //   ) {
// //     const locationFilter = this.resolveLocationFilter(
// //       creator,
// //       query.locationId,
// //     );
// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);
// //     const page = query.page ?? 1;
// //     const pageSize = query.pageSize ?? 25;

// //     const customerWhere: any = { tenantId: creator.tenantId };
// //     if (locationFilter) {
// //       customerWhere.locationId = Array.isArray(locationFilter)
// //         ? { [Op.in]: locationFilter }
// //         : locationFilter;
// //     }

// //     const newCustomerWhere: any = {
// //       ...customerWhere,
// //       createdAt: { [Op.between]: [startDate, endDate] },
// //     };
// //     const newCustomers = await Customer.findAll({ where: newCustomerWhere });
// //     const newCustomerIds = new Set(newCustomers.map((c) => c.id));

// //     // Returning = transacted in range AND their account predates
// //     // the range start. Found via transactions (not a customer-table
// //     // date filter), since "returning" is inherently about ACTIVITY,
// //     // not registration.
// //     const txWhere: any = { createdAt: { [Op.between]: [startDate, endDate] } };
// //     if (locationFilter) txWhere.locationId = locationFilter;
// //     const txs = await walletTransactionRepository.findAllForReport(
// //       creator.tenantId,
// //       txWhere,
// //     );

// //     const cardIds = [...new Set(txs.map((t) => t.cardId))];
// //     const cards = cardIds.length
// //       ? await Card.findAll({ where: { id: cardIds } })
// //       : [];
// //     const cardMap = new Map(cards.map((c) => [c.id, c]));

// //     const activeCustomerIds = new Set<string>();
// //     for (const t of txs) {
// //       const card = cardMap.get(t.cardId);
// //       if (card?.customerId) activeCustomerIds.add(card.customerId);
// //     }

// //     const returningCustomerIds = [...activeCustomerIds].filter(
// //       (id) => !newCustomerIds.has(id),
// //     );
// //     const returningCustomers = returningCustomerIds.length
// //       ? await Customer.findAll({ where: { id: returningCustomerIds } })
// //       : [];

// //     // Per-customer transaction totals, needed for both segments'
// //     // detail rows.
// //     const spendByCustomer = new Map<
// //       string,
// //       { recharged: number; spent: number; lastActivityAt: Date }
// //     >();
// //     for (const t of txs) {
// //       const card = cardMap.get(t.cardId);
// //       if (!card?.customerId) continue;
// //       if (!spendByCustomer.has(card.customerId)) {
// //         spendByCustomer.set(card.customerId, {
// //           recharged: 0,
// //           spent: 0,
// //           lastActivityAt: t.createdAt,
// //         });
// //       }
// //       const s = spendByCustomer.get(card.customerId)!;
// //       const amt = parseFloat(t.finalAmount || "0");
// //       if (t.type === "recharge") s.recharged += amt;
// //       else if (t.type === "deduct") s.spent += amt;
// //       if (new Date(t.createdAt) > new Date(s.lastActivityAt)) {
// //         s.lastActivityAt = t.createdAt;
// //       }
// //     }

// //     const buildRow = (c: any, segment: "new" | "returning") => {
// //       const s = spendByCustomer.get(c.id);
// //       return {
// //         customerId: c.id,
// //         customerName: c.name,
// //         customerPhone: c.phone,
// //         segment,
// //         registeredAt: c.createdAt,
// //         totalRecharged: (s?.recharged ?? 0).toFixed(2),
// //         totalSpent: (s?.spent ?? 0).toFixed(2),
// //         lastActivityAt: s?.lastActivityAt ?? null,
// //       };
// //     };

// //     let allRows = [
// //       ...newCustomers.map((c) => buildRow(c, "new")),
// //       ...returningCustomers.map((c) => buildRow(c, "returning")),
// //     ];

// //     if (query.segment) {
// //       allRows = allRows.filter((r) => r.segment === query.segment);
// //     }
// //     allRows.sort(
// //       (a, b) =>
// //         new Date(b.lastActivityAt ?? b.registeredAt).getTime() -
// //         new Date(a.lastActivityAt ?? a.registeredAt).getTime(),
// //     );

// //     const total = allRows.length;
// //     const totalPages = Math.max(1, Math.ceil(total / pageSize));
// //     const customers = allRows.slice((page - 1) * pageSize, page * pageSize);

// //     return {
// //       summary: {
// //         totalNew: newCustomers.length,
// //         totalReturning: returningCustomers.length,
// //         newCustomerRevenue: newCustomers
// //           .reduce((sum, c) => sum + (spendByCustomer.get(c.id)?.spent ?? 0), 0)
// //           .toFixed(2),
// //         returningCustomerRevenue: returningCustomers
// //           .reduce((sum, c) => sum + (spendByCustomer.get(c.id)?.spent ?? 0), 0)
// //           .toFixed(2),
// //       },
// //       customers,
// //       pagination: { total, page, pageSize, totalPages },
// //     };
// //   }
// // }

// // export default new ReportService();

// // // export default new ReportService();
// // import { Op } from "sequelize";
// // import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// // import paymentSplitRepository from "../repositories/paymentSplit.repository";
// // import cardReissueRepository from "../repositories/cardReissue.repository";
// // import customerPackageRepository from "../repositories/customerPackage.repository";
// // import { LocationRepository } from "../repositories/location.repository";
// // import Device from "../db/models/device";
// // import { istStart, istEnd, istHour, istDayOfWeek } from "../utils/date.util";
// // import { getPartyCollection } from "./partyCollection.service";

// // import { ForbiddenError } from "../utils/errors/app.error";
// // import User from "../db/models/user";
// // import Customer from "../db/models/customer";
// // import Card from "../db/models/card";
// // import CardResetLog from "../db/models/cardResetingLog";
// // import RedemptionItem from "../db/models/redemptionItem";
// // import DirectSale from "../db/models/directSale";
// // import DirectSaleItem from "../db/models/directSaleItem";
// // import Location from "../db/models/location";
// // import {
// //   PaymentReportQuery,
// //   LostCardReportQuery,
// //   CustomerActivityReportQuery,
// //   CustomerPackageReportQuery,
// //   TokenRedeemReportQuery,
// //   DirectSaleReportQuery,
// //   CardReversalReportQuery,
// //   VipCustomerReportQuery,
// //   NewVsReturningReportQuery,
// //   BranchComparisonReportQuery,
// //   StaffPerformanceReportQuery,
// // } from "../dto/report.dto";

// // const locationRepository = new LocationRepository();

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // class ReportService {
// //   private resolveLocationFilter(
// //     creator: CreatorContext,
// //     requestedLocationId?: string,
// //   ): string[] | undefined {
// //     if (creator.role === "tenant_super_admin") {
// //       return requestedLocationId ? [requestedLocationId] : undefined;
// //     }
// //     if (
// //       requestedLocationId &&
// //       !creator.locationIds.includes(requestedLocationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You don't have access to that branch's reports",
// //       );
// //     }
// //     return creator.locationIds;
// //   }

// //   async getPaymentReport(creator: CreatorContext, query: PaymentReportQuery) {
// //     const locationFilter = this.resolveLocationFilter(
// //       creator,
// //       query.locationId,
// //     );

// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);
// //     const page = query.page ?? 1;
// //     const pageSize = query.pageSize ?? 50;

// //     const where: any = {
// //       type: "recharge",
// //       createdAt: { [Op.between]: [startDate, endDate] },
// //     };
// //     if (locationFilter) where.locationId = locationFilter;
// //     if (query.paymentMode) where.paymentMode = query.paymentMode;
// //     if (query.cashierId) where.cashierId = query.cashierId;
// //     if (!query.includeReversed) where.isReversed = false;

// //     const [rows, total] = await Promise.all([
// //       walletTransactionRepository.findForReport(
// //         creator.tenantId,
// //         where,
// //         pageSize,
// //         (page - 1) * pageSize,
// //       ),
// //       walletTransactionRepository.countForReport(creator.tenantId, where),
// //     ]);

// //     // MOVED UP (was fetched further down) - the online list below needs the
// //     // full result set before the card / customer lookups run.
// //     const allMatching = await walletTransactionRepository.findAllForReport(
// //       creator.tenantId,
// //       where,
// //     );
// //     // NEW - online (app / Razorpay) payments: no cashier is involved, so
// //     // nobody at the counter knows where this money came from. Newest first,
// //     // capped so a very long range cannot make the response huge (the totals
// //     // below always count every one).
// //     const ONLINE_LIST_CAP = 200;
// //     const onlineAll = allMatching.filter((t) => t.cashierId === null);
// //     const onlineListTxs = [...onlineAll]
// //       .sort(
// //         (a, b) =>
// //           new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
// //       )
// //       .slice(0, ONLINE_LIST_CAP);

// //     const cashierIds = [
// //       ...new Set(rows.map((r) => r.cashierId).filter(Boolean)),
// //     ] as string[];
// //     const reversedByIds = [
// //       ...new Set(rows.map((r) => (r as any).reversedBy).filter(Boolean)),
// //     ] as string[];
// //     const allUserIds = [...new Set([...cashierIds, ...reversedByIds])];
// //     const users = allUserIds.length
// //       ? await User.findAll({ where: { id: allUserIds } })
// //       : [];
// //     const userMap = new Map(users.map((u) => [u.id, u.name]));

// //     const locationIds = [
// //       ...new Set([...rows, ...onlineListTxs].map((r) => r.locationId)),
// //     ];
// //     const locations = await Promise.all(
// //       locationIds.map((id) =>
// //         locationRepository.findByIdForTenant(creator.tenantId, id),
// //       ),
// //     );
// //     const locationMap = new Map(
// //       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
// //     );

// //     // NEW - which card / which customer each payment was for (display
// //     // only). Wallet transaction -> card -> customer, all tenant-scoped,
// //     // and a missing/unassigned card or customer just shows "—".
// //     //
// //     // A card's CURRENT customer is not always who paid: when a card is
// //     // reset or recycled, card.customerId is cleared and the card can go
// //     // to someone else. Every such reset writes a card_reset_logs row
// //     // holding the customer it had until that moment, so for a payment
// //     // made BEFORE a later reset, the owner at payment time is that log's
// //     // previousCustomerId (the first reset after the payment); only a
// //     // payment made after the card's last reset belongs to the current
// //     // customer. Read-only - no schema change.
// //     const cardIds = [
// //       ...new Set(
// //         [...rows, ...onlineListTxs].map((r) => r.cardId).filter(Boolean),
// //       ),
// //     ] as string[];
// //     const cards = cardIds.length
// //       ? await Card.findAll({
// //           where: { id: cardIds, tenantId: creator.tenantId },
// //         })
// //       : [];
// //     const cardMap = new Map(cards.map((c) => [c.id, c]));
// //     const resetLogs = cardIds.length
// //       ? await CardResetLog.findAll({
// //           where: { cardId: cardIds, tenantId: creator.tenantId },
// //           order: [["createdAt", "ASC"]],
// //         })
// //       : [];
// //     const resetsByCard = new Map<string, CardResetLog[]>();
// //     for (const log of resetLogs) {
// //       const list = resetsByCard.get(log.cardId) ?? [];
// //       list.push(log);
// //       resetsByCard.set(log.cardId, list);
// //     }
// //     const ownerAt = (cardId: string, paidAt: Date): string | null => {
// //       const nextReset = (resetsByCard.get(cardId) ?? []).find(
// //         (l) => new Date(l.createdAt).getTime() > new Date(paidAt).getTime(),
// //       );
// //       if (nextReset) return nextReset.previousCustomerId;
// //       return cardMap.get(cardId)?.customerId ?? null;
// //     };
// //     const customerIds = [
// //       ...new Set(
// //         [
// //           ...cards.map((c) => c.customerId),
// //           ...resetLogs.map((l) => l.previousCustomerId),
// //         ].filter(Boolean),
// //       ),
// //     ] as string[];
// //     const customers = customerIds.length
// //       ? await Customer.findAll({
// //           where: { id: customerIds, tenantId: creator.tenantId },
// //         })
// //       : [];
// //     const customerNameMap = new Map(customers.map((c) => [c.id, c.name]));

// //     const detailedRows = await Promise.all(
// //       rows.map(async (r) => {
// //         const splits =
// //           r.paymentMode === "MIXED"
// //             ? await paymentSplitRepository.findByTransaction(
// //                 creator.tenantId,
// //                 r.id,
// //               )
// //             : [];
// //         const card = r.cardId ? cardMap.get(r.cardId) : undefined;
// //         const ownerId = r.cardId ? ownerAt(r.cardId, r.createdAt) : null;
// //         return {
// //           id: r.id,
// //           createdAt: r.createdAt,
// //           finalAmount: r.finalAmount,
// //           amountMain: r.amountMain,
// //           amountBonus: r.amountBonus,
// //           paymentMode: r.paymentMode,
// //           isReversed: (r as any).isReversed,
// //           locationName: locationMap.get(r.locationId) ?? "—",
// //           customerName: ownerId ? (customerNameMap.get(ownerId) ?? "—") : "—",
// //           cardRfid: card?.rfidUid ?? "—",
// //           cashierName: r.cashierId
// //             ? (userMap.get(r.cashierId) ?? "Unknown")
// //             : "System",
// //           splits: splits.map((s) => ({
// //             paymentMode: s.paymentMode,
// //             amount: s.amount,
// //           })),
// //           reversal: (r as any).isReversed
// //             ? {
// //                 reason: (r as any).reversalReason,
// //                 remarks: (r as any).reversalRemarks,
// //                 reversedAt: (r as any).reversedAt,
// //                 reversedByName: (r as any).reversedBy
// //                   ? (userMap.get((r as any).reversedBy) ?? "Unknown")
// //                   : null,
// //               }
// //             : null,
// //         };
// //       }),
// //     );

// //     const byTender: Record<string, number> = { CASH: 0, CARD: 0, UPI: 0 };

// //     for (const t of allMatching) {
// //       if (t.paymentMode === "MIXED") {
// //         const splits = await paymentSplitRepository.findByTransaction(
// //           creator.tenantId,
// //           t.id,
// //         );
// //         for (const s of splits) {
// //           byTender[s.paymentMode] =
// //             (byTender[s.paymentMode] ?? 0) + parseFloat(s.amount);
// //         }
// //       } else if (t.paymentMode) {
// //         byTender[t.paymentMode] =
// //           (byTender[t.paymentMode] ?? 0) + parseFloat(t.finalAmount);
// //       }
// //     }

// //     const totalCollected = Object.values(byTender).reduce((a, b) => a + b, 0);
// //     const transactionCount = allMatching.length;

// //     const reversedCount = await walletTransactionRepository.countForReport(
// //       creator.tenantId,
// //       {
// //         ...where,
// //         isReversed: true,
// //       },
// //     );

// //     // NEW - party payments (booking_payments) were never part of this
// //     // report, so a day with a Rs.32,100 party showed only the card money.
// //     // They are returned SEPARATELY (not mixed into the paginated card
// //     // rows above, and not added into totalCollected, so every existing
// //     // number keeps its meaning) and the screen shows them as their own
// //     // block with a combined grand total.
// //     // Same filters as the report: branch, cashier (= who took the
// //     // payment) and payment mode. A "MIXED" filter can never match a party
// //     // payment (they are always one mode), so it yields none.
// //     const partyTenderFilter =
// //       query.paymentMode === "CASH" ||
// //       query.paymentMode === "CARD" ||
// //       query.paymentMode === "UPI"
// //         ? (query.paymentMode.toLowerCase() as "cash" | "card" | "upi")
// //         : undefined;
// //     const party =
// //       query.paymentMode && !partyTenderFilter
// //         ? null
// //         : await getPartyCollection({
// //             tenantId: creator.tenantId,
// //             locationIds: locationFilter,
// //             from: startDate,
// //             to: endDate,
// //             recordedBy: query.cashierId,
// //             tender: partyTenderFilter,
// //             withRows: true,
// //           });
// //     const partyTotal = party?.total ?? 0;

// //     // NEW - online money per tender (online payments are always a single
// //     // CARD or UPI tender, never MIXED). In-store = summary - online.
// //     const onlineByTender: Record<string, number> = { CASH: 0, CARD: 0, UPI: 0 };
// //     let onlineTotal = 0;
// //     for (const t of onlineAll) {
// //       const amt = parseFloat(t.finalAmount);
// //       onlineTotal += amt;
// //       if (t.paymentMode && t.paymentMode !== "MIXED") {
// //         onlineByTender[t.paymentMode] =
// //           (onlineByTender[t.paymentMode] ?? 0) + amt;
// //       }
// //     }
// //     const onlinePayments = onlineListTxs.map((t) => {
// //       const ownerId = t.cardId ? ownerAt(t.cardId, t.createdAt) : null;
// //       const original = (t as any).originalPaymentMode as string | null;
// //       return {
// //         id: t.id,
// //         createdAt: t.createdAt,
// //         amount: t.finalAmount,
// //         tender: t.paymentMode,
// //         // set when staff corrected the mode afterwards (e.g. UPI -> CARD)
// //         originalTender:
// //           original && original !== t.paymentMode ? original : null,
// //         customerName: ownerId ? (customerNameMap.get(ownerId) ?? "—") : "—",
// //         cardRfid: t.cardId ? (cardMap.get(t.cardId)?.rfidUid ?? "—") : "—",
// //         locationName: locationMap.get(t.locationId) ?? "—",
// //         isReversed: !!(t as any).isReversed,
// //       };
// //     });

// //     return {
// //       // NEW - app / online payments, already counted inside summary.
// //       online: {
// //         total: onlineTotal.toFixed(2),
// //         count: onlineAll.length,
// //         byTender: {
// //           CASH: onlineByTender.CASH.toFixed(2),
// //           CARD: onlineByTender.CARD.toFixed(2),
// //           UPI: onlineByTender.UPI.toFixed(2),
// //         },
// //         payments: onlinePayments,
// //         listCapped: onlineAll.length > ONLINE_LIST_CAP,
// //       },
// //       party: {
// //         total: partyTotal.toFixed(2),
// //         count: party?.count ?? 0,
// //         byTender: {
// //           CASH: (party?.byTender.cash ?? 0).toFixed(2),
// //           CARD: (party?.byTender.card ?? 0).toFixed(2),
// //           UPI: (party?.byTender.upi ?? 0).toFixed(2),
// //         },
// //         reversedTotal: (party?.reversedTotal ?? 0).toFixed(2),
// //         reversedCount: party?.reversedCount ?? 0,
// //         // every payment in the range, newest last; voided ones flagged
// //         payments: party?.rows ?? [],
// //         // card money + party money, per mode and overall
// //         grandTotal: (totalCollected + partyTotal).toFixed(2),
// //         grandByTender: {
// //           CASH: (byTender.CASH + (party?.byTender.cash ?? 0)).toFixed(2),
// //           CARD: (byTender.CARD + (party?.byTender.card ?? 0)).toFixed(2),
// //           UPI: (byTender.UPI + (party?.byTender.upi ?? 0)).toFixed(2),
// //         },
// //       },
// //       summary: {
// //         totalCollected: totalCollected.toFixed(2),
// //         transactionCount,
// //         averageTransaction:
// //           transactionCount > 0
// //             ? (totalCollected / transactionCount).toFixed(2)
// //             : "0.00",
// //         byTender: {
// //           CASH: byTender.CASH.toFixed(2),
// //           CARD: byTender.CARD.toFixed(2),
// //           UPI: byTender.UPI.toFixed(2),
// //         },
// //         reversedCount,
// //       },
// //       transactions: detailedRows,
// //       pagination: { page, pageSize, total },
// //     };
// //   }

// //   async getLostCardReport(creator: CreatorContext, query: LostCardReportQuery) {
// //     const locationFilter = this.resolveLocationFilter(
// //       creator,
// //       query.locationId,
// //     );

// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);
// //     const page = query.page ?? 1;
// //     const pageSize = query.pageSize ?? 50;

// //     const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
// //     if (locationFilter) where.locationId = locationFilter;
// //     if (query.reason) where.reason = query.reason;

// //     const [rows, total] = await Promise.all([
// //       cardReissueRepository.findForReport(
// //         creator.tenantId,
// //         where,
// //         pageSize,
// //         (page - 1) * pageSize,
// //       ),
// //       cardReissueRepository.countForReport(creator.tenantId, where),
// //     ]);

// //     const staffIds = [...new Set(rows.map((r) => r.reissuedBy))];
// //     const customerIds = [...new Set(rows.map((r) => r.customerId))];
// //     const [staff, customers] = await Promise.all([
// //       staffIds.length
// //         ? User.findAll({ where: { id: staffIds } })
// //         : Promise.resolve([]),
// //       customerIds.length
// //         ? Customer.findAll({ where: { id: customerIds } })
// //         : Promise.resolve([]),
// //     ]);
// //     const staffMap = new Map(staff.map((u) => [u.id, u.name]));
// //     const customerMap = new Map(
// //       customers.map((c) => [c.id, { name: c.name, phone: c.phone }]),
// //     );

// //     const locationIds = [...new Set(rows.map((r) => r.locationId))];
// //     const locations = await Promise.all(
// //       locationIds.map((id) =>
// //         locationRepository.findByIdForTenant(creator.tenantId, id),
// //       ),
// //     );
// //     const locationMap = new Map(
// //       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
// //     );

// //     const feeTransactionIds = rows
// //       .map((r) => r.feeTransactionId)
// //       .filter(Boolean) as string[];
// //     const feeTransactions = feeTransactionIds.length
// //       ? await Promise.all(
// //           feeTransactionIds.map((id) =>
// //             walletTransactionRepository.findByIdForTenant(creator.tenantId, id),
// //           ),
// //         )
// //       : [];
// //     const feeTxMap = new Map(
// //       feeTransactions.filter(Boolean).map((t) => [t!.id, t!]),
// //     );

// //     const detailedRows = await Promise.all(
// //       rows.map(async (r) => {
// //         const feeTx = r.feeTransactionId
// //           ? feeTxMap.get(r.feeTransactionId)
// //           : null;
// //         const splits =
// //           feeTx?.paymentMode === "MIXED"
// //             ? await paymentSplitRepository.findByTransaction(
// //                 creator.tenantId,
// //                 feeTx.id,
// //               )
// //             : [];
// //         return {
// //           id: r.id,
// //           createdAt: r.createdAt,
// //           oldCardRfid: (r as any).oldCard?.rfidUid ?? "—",
// //           newCardRfid: (r as any).newCard?.rfidUid ?? "—",
// //           customerName: customerMap.get(r.customerId)?.name ?? "Unknown",
// //           customerPhone: customerMap.get(r.customerId)?.phone ?? "—",
// //           locationName: locationMap.get(r.locationId) ?? "—",
// //           reissuedByName: staffMap.get(r.reissuedBy) ?? "Unknown",
// //           reason: r.reason,
// //           remarks: r.remarks,
// //           feeAmount: feeTx?.finalAmount ?? "0.00",
// //           feePaymentMode: feeTx?.paymentMode ?? null,
// //           feeSplits: splits.map((s) => ({
// //             paymentMode: s.paymentMode,
// //             amount: s.amount,
// //           })),
// //           mainBalanceCarried: r.mainBalanceCarried,
// //           bonusBalanceCarried: r.bonusBalanceCarried,
// //           ticketBalanceCarried: r.ticketBalanceCarried,
// //         };
// //       }),
// //     );

// //     const allMatching = await cardReissueRepository.findAllForReport(
// //       creator.tenantId,
// //       where,
// //     );
// //     let totalFees = 0;
// //     let totalBalanceProtected = 0;
// //     const byReason: Record<string, number> = {
// //       lost: 0,
// //       damaged: 0,
// //       stolen: 0,
// //       other: 0,
// //     };

// //     for (const r of allMatching) {
// //       byReason[r.reason] = (byReason[r.reason] ?? 0) + 1;
// //       totalBalanceProtected +=
// //         parseFloat(r.mainBalanceCarried) + parseFloat(r.bonusBalanceCarried);
// //       if (r.feeTransactionId) {
// //         const tx = await walletTransactionRepository.findByIdForTenant(
// //           creator.tenantId,
// //           r.feeTransactionId,
// //         );
// //         if (tx) totalFees += parseFloat(tx.finalAmount);
// //       }
// //     }

// //     const totalReissues = allMatching.length;

// //     return {
// //       summary: {
// //         totalReissues,
// //         totalFeesCollected: totalFees.toFixed(2),
// //         averageFee:
// //           totalReissues > 0 ? (totalFees / totalReissues).toFixed(2) : "0.00",
// //         totalBalanceProtected: totalBalanceProtected.toFixed(2),
// //         byReason,
// //       },
// //       reissues: detailedRows,
// //       pagination: { page, pageSize, total },
// //     };
// //   }

// //   // NEW - Customer Activity / Balance Report. Grouped BY CUSTOMER (not
// //   // by transaction), across ALL their transactions in the range,
// //   // regardless of which card was used - a reissue mid-day shouldn't
// //   // split a customer's day into two invisible halves. Pagination
// //   // happens AFTER grouping, since the unit here is "a customer," not
// //   // "a row."
// //   // async getCustomerActivityReport(
// //   //   creator: CreatorContext,
// //   //   query: CustomerActivityReportQuery,
// //   // ) {
// //   //   const locationFilter = this.resolveLocationFilter(
// //   //     creator,
// //   //     query.locationId,
// //   //   );
// //   //   const startDate = new Date(`${query.startDate}T00:00:00`);
// //   //   const endDate = new Date(`${query.endDate}T23:59:59`);
// //   //   const page = query.page ?? 1;
// //   //   const pageSize = query.pageSize ?? 25;

// //   //   const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
// //   //   if (locationFilter) where.locationId = locationFilter;

// //   //   const emptyResult = {
// //   //     summary: {
// //   //       totalCustomers: 0,
// //   //       totalRecharged: "0.00",
// //   //       totalSpent: "0.00",
// //   //       totalReversed: "0.00",
// //   //       totalReissueFees: "0.00",
// //   //     },
// //   //     customers: [] as any[],
// //   //     pagination: { page, pageSize, total: 0 },
// //   //   };

// //   //   const allTxs = await walletTransactionRepository.findAllForReport(
// //   //     creator.tenantId,
// //   //     where,
// //   //   );
// //   //   if (allTxs.length === 0) return emptyResult;

// //   //   const cardIds = [...new Set(allTxs.map((t) => t.cardId))];
// //   //   const cards = await Card.findAll({ where: { id: cardIds } });
// //   //   const cardMap = new Map(cards.map((c) => [c.id, c]));

// //   //   const customerIds = [
// //   //     ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
// //   //   ] as string[];
// //   //   let matchedCustomers = customerIds.length
// //   //     ? await Customer.findAll({ where: { id: customerIds } })
// //   //     : [];
// //   //   if (query.search) {
// //   //     const term = query.search.toLowerCase();
// //   //     matchedCustomers = matchedCustomers.filter(
// //   //       (c) =>
// //   //         (c.name ?? "").toLowerCase().includes(term) ||
// //   //         (c.phone ?? "").includes(term),
// //   //     );
// //   //   }
// //   //   const allowedCustomerIds = new Set(matchedCustomers.map((c) => c.id));
// //   //   const customerMap = new Map(matchedCustomers.map((c) => [c.id, c]));
// //   //   if (allowedCustomerIds.size === 0) return emptyResult;

// //   //   const staffIds = [
// //   //     ...new Set(allTxs.map((t) => t.cashierId).filter(Boolean)),
// //   //   ] as string[];
// //   //   const reversedByIds = [
// //   //     ...new Set(allTxs.map((t) => (t as any).reversedBy).filter(Boolean)),
// //   //   ] as string[];
// //   //   const allUserIds = [...new Set([...staffIds, ...reversedByIds])];
// //   //   const users = allUserIds.length
// //   //     ? await User.findAll({ where: { id: allUserIds } })
// //   //     : [];
// //   //   const userMap = new Map(users.map((u) => [u.id, u.name]));

// //   //   const groups = new Map<string, any>();
// //   //   for (const t of allTxs) {
// //   //     const card = cardMap.get(t.cardId);
// //   //     if (!card || !card.customerId || !allowedCustomerIds.has(card.customerId))
// //   //       continue;

// //   //     if (!groups.has(card.customerId)) {
// //   //       groups.set(card.customerId, {
// //   //         customerId: card.customerId,
// //   //         totalRecharged: 0,
// //   //         totalSpent: 0,
// //   //         totalReversed: 0,
// //   //         totalReissueFees: 0,
// //   //         ticketsWon: 0,
// //   //         ticketsDeposited: 0,
// //   //         transactionCount: 0,
// //   //         lastActivityAt: t.createdAt,
// //   //         cardsTouched: new Set<string>(),
// //   //         rawTxs: [] as any[],
// //   //       });
// //   //     }
// //   //     const g = groups.get(card.customerId);
// //   //     g.transactionCount += 1;
// //   //     g.cardsTouched.add(card.id);
// //   //     if (new Date(t.createdAt) > new Date(g.lastActivityAt))
// //   //       g.lastActivityAt = t.createdAt;

// //   //     const finalAmount = parseFloat(t.finalAmount || "0");
// //   //     if (t.type === "recharge") g.totalRecharged += finalAmount;
// //   //     else if (t.type === "deduct") g.totalSpent += finalAmount;
// //   //     else if (t.type === "reversal") g.totalReversed += finalAmount;
// //   //     else if (t.type === "reissue_fee") g.totalReissueFees += finalAmount;
// //   //     else if (t.type === "ticket_credit") g.ticketsWon += t.amountTickets || 0;
// //   //     else if (t.type === "ticket_deposit")
// //   //       g.ticketsDeposited += t.amountTickets || 0;

// //   //     g.rawTxs.push(t);
// //   //   }

// //   //   let summaryRecharged = 0,
// //   //     summarySpent = 0,
// //   //     summaryReversed = 0,
// //   //     summaryReissueFees = 0;
// //   //   for (const g of groups.values()) {
// //   //     summaryRecharged += g.totalRecharged;
// //   //     summarySpent += g.totalSpent;
// //   //     summaryReversed += g.totalReversed;
// //   //     summaryReissueFees += g.totalReissueFees;
// //   //   }

// //   //   const allGroups = [...groups.values()].sort(
// //   //     (a, b) =>
// //   //       new Date(b.lastActivityAt).getTime() -
// //   //       new Date(a.lastActivityAt).getTime(),
// //   //   );
// //   //   const total = allGroups.length;
// //   //   const pageGroups = allGroups.slice((page - 1) * pageSize, page * pageSize);

// //   //   // Splits/reversal detail only enriched for the CURRENT PAGE's
// //   //   // transactions - doing this for every customer in the whole date
// //   //   // range upfront would be wasteful for a busy day.
// //   //   const customers = await Promise.all(
// //   //     pageGroups.map(async (g) => {
// //   //       const customer = customerMap.get(g.customerId);
// //   //       const cardsTouched = [...g.cardsTouched]
// //   //         .map((id) => cardMap.get(id))
// //   //         .filter(Boolean) as any[];
// //   //       const activeCard =
// //   //         cardsTouched.find((c) => c.status === "active") ??
// //   //         cardsTouched[cardsTouched.length - 1];

// //   //       const sortedRaw = [...g.rawTxs].sort(
// //   //         (a: any, b: any) =>
// //   //           new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
// //   //       );

// //   //       const transactions = await Promise.all(
// //   //         sortedRaw.map(async (t: any) => {
// //   //           const card = cardMap.get(t.cardId);
// //   //           const splits =
// //   //             t.paymentMode === "MIXED"
// //   //               ? await paymentSplitRepository.findByTransaction(
// //   //                   creator.tenantId,
// //   //                   t.id,
// //   //                 )
// //   //               : [];
// //   //           return {
// //   //             id: t.id,
// //   //             createdAt: t.createdAt,
// //   //             type: t.type,
// //   //             cardRfid: card?.rfidUid ?? "—",
// //   //             finalAmount: t.finalAmount,
// //   //             amountMain: t.amountMain,
// //   //             amountBonus: t.amountBonus,
// //   //             amountTickets: t.amountTickets,
// //   //             paymentMode: t.paymentMode,
// //   //             splits: splits.map((s) => ({
// //   //               paymentMode: s.paymentMode,
// //   //               amount: s.amount,
// //   //             })),
// //   //             isReversed: t.isReversed,
// //   //             cashierName: t.cashierId
// //   //               ? (userMap.get(t.cashierId) ?? "Unknown")
// //   //               : "System",
// //   //             reversal: t.isReversed
// //   //               ? {
// //   //                   reason: t.reversalReason,
// //   //                   remarks: t.reversalRemarks,
// //   //                   reversedAt: t.reversedAt,
// //   //                   reversedByName: t.reversedBy
// //   //                     ? (userMap.get(t.reversedBy) ?? "Unknown")
// //   //                     : null,
// //   //                 }
// //   //               : null,
// //   //           };
// //   //         }),
// //   //       );

// //   //       return {
// //   //         customerId: g.customerId,
// //   //         customerName: customer?.name ?? "Unknown",
// //   //         customerPhone: customer?.phone ?? "—",
// //   //         cardRfid: activeCard?.rfidUid ?? "—",
// //   //         cardStatus: activeCard?.status ?? "unassigned",
// //   //         currentMainBalance: activeCard?.mainBalance ?? "0.00",
// //   //         currentBonusBalance: activeCard?.bonusBalance ?? "0.00",
// //   //         currentTicketBalance: activeCard?.ticketBalance ?? 0,
// //   //         totalRecharged: g.totalRecharged.toFixed(2),
// //   //         totalSpent: g.totalSpent.toFixed(2),
// //   //         totalReversed: g.totalReversed.toFixed(2),
// //   //         totalReissueFees: g.totalReissueFees.toFixed(2),
// //   //         ticketsWon: g.ticketsWon,
// //   //         ticketsDeposited: g.ticketsDeposited,
// //   //         transactionCount: g.transactionCount,
// //   //         lastActivityAt: g.lastActivityAt,
// //   //         multipleCardsUsed: cardsTouched.length > 1,
// //   //         transactions,
// //   //       };
// //   //     }),
// //   //   );

// //   //   return {
// //   //     summary: {
// //   //       totalCustomers: total,
// //   //       totalRecharged: summaryRecharged.toFixed(2),
// //   //       totalSpent: summarySpent.toFixed(2),
// //   //       totalReversed: summaryReversed.toFixed(2),
// //   //       totalReissueFees: summaryReissueFees.toFixed(2),
// //   //     },
// //   //     customers,
// //   //     pagination: { page, pageSize, total },
// //   //   };
// //   // }
// //   async getCustomerActivityReport(
// //     creator: CreatorContext,
// //     query: CustomerActivityReportQuery,
// //   ) {
// //     const locationFilter = this.resolveLocationFilter(
// //       creator,
// //       query.locationId,
// //     );
// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);
// //     const page = query.page ?? 1;
// //     const pageSize = query.pageSize ?? 25;

// //     const emptyResult = {
// //       summary: {
// //         totalCustomers: 0,
// //         totalRecharged: "0.00",
// //         totalSpent: "0.00",
// //         totalReversed: "0.00",
// //         totalReissueFees: "0.00",
// //       },
// //       customers: [] as any[],
// //       pagination: { page, pageSize, total: 0 },
// //     };

// //     // Tap-to-filter. A tapped RFID resolves to exactly one customer,
// //     // bypassing the fuzzy name/phone search entirely - a wrong card
// //     // scanned or a card with no customer both surface as an explicit
// //     // tapError, rather than silently falling back to "show everyone,"
// //     // which would be a confusing failure mode right at a cashier
// //     // counter.
// //     let tapFilterCustomerId: string | undefined;
// //     if (query.rfidUid) {
// //       const tappedCard = await Card.findOne({
// //         where: { tenantId: creator.tenantId, rfidUid: query.rfidUid },
// //       });
// //       if (!tappedCard || !tappedCard.customerId) {
// //         return {
// //           ...emptyResult,
// //           tapError: !tappedCard
// //             ? "No card registered with this RFID"
// //             : "This card isn't linked to a customer yet",
// //         };
// //       }
// //       tapFilterCustomerId = tappedCard.customerId;
// //     }

// //     const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
// //     if (locationFilter) where.locationId = locationFilter;

// //     const allTxs = await walletTransactionRepository.findAllForReport(
// //       creator.tenantId,
// //       where,
// //     );
// //     if (allTxs.length === 0) return emptyResult;

// //     const cardIds = [...new Set(allTxs.map((t) => t.cardId))];
// //     const cards = await Card.findAll({ where: { id: cardIds } });
// //     const cardMap = new Map(cards.map((c) => [c.id, c]));

// //     // NEW - device batch-lookup, same pattern getTransactionHistory()
// //     // already uses in card.service.ts. Without this, every play row
// //     // shows a generic "Play / Deduction" label with no way to tell
// //     // which physical machine it happened on.
// //     const deviceIds = [
// //       ...new Set(allTxs.map((t: any) => t.deviceId).filter(Boolean)),
// //     ] as string[];
// //     const devices = deviceIds.length
// //       ? await Device.findAll({
// //           where: { id: deviceIds },
// //           attributes: ["id", "name", "machineNo"],
// //         })
// //       : [];
// //     const deviceMap = new Map(devices.map((d) => [d.id, d]));

// //     const customerIds = [
// //       ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
// //     ] as string[];
// //     let matchedCustomers = customerIds.length
// //       ? await Customer.findAll({ where: { id: customerIds } })
// //       : [];

// //     // Tap-filter takes priority over the text search box. If both are
// //     // somehow present in one request, the tap wins - it's the more
// //     // precise, deliberate action.
// //     if (tapFilterCustomerId) {
// //       matchedCustomers = matchedCustomers.filter(
// //         (c) => c.id === tapFilterCustomerId,
// //       );
// //     } else if (query.search) {
// //       const term = query.search.toLowerCase();
// //       matchedCustomers = matchedCustomers.filter(
// //         (c) =>
// //           (c.name ?? "").toLowerCase().includes(term) ||
// //           (c.phone ?? "").includes(term),
// //       );
// //     }
// //     const allowedCustomerIds = new Set(matchedCustomers.map((c) => c.id));
// //     const customerMap = new Map(matchedCustomers.map((c) => [c.id, c]));
// //     if (allowedCustomerIds.size === 0) {
// //       // A tap that resolved to a real customer with no transactions in
// //       // this date range deserves a different message than a generic
// //       // "no results" - the customer exists, they just didn't transact
// //       // within the selected range.
// //       if (tapFilterCustomerId) {
// //         return {
// //           ...emptyResult,
// //           tapError: "No activity for this customer in the selected date range",
// //         };
// //       }
// //       return emptyResult;
// //     }

// //     const staffIds = [
// //       ...new Set(allTxs.map((t) => t.cashierId).filter(Boolean)),
// //     ] as string[];
// //     const reversedByIds = [
// //       ...new Set(allTxs.map((t) => (t as any).reversedBy).filter(Boolean)),
// //     ] as string[];
// //     const allUserIds = [...new Set([...staffIds, ...reversedByIds])];
// //     const users = allUserIds.length
// //       ? await User.findAll({ where: { id: allUserIds } })
// //       : [];
// //     const userMap = new Map(users.map((u) => [u.id, u.name]));

// //     const groups = new Map<string, any>();
// //     for (const t of allTxs) {
// //       const card = cardMap.get(t.cardId);
// //       if (!card || !card.customerId || !allowedCustomerIds.has(card.customerId))
// //         continue;

// //       if (!groups.has(card.customerId)) {
// //         groups.set(card.customerId, {
// //           customerId: card.customerId,
// //           totalRecharged: 0,
// //           totalSpent: 0,
// //           totalReversed: 0,
// //           totalReissueFees: 0,
// //           ticketsWon: 0,
// //           ticketsDeposited: 0,
// //           transactionCount: 0,
// //           lastActivityAt: t.createdAt,
// //           cardsTouched: new Set<string>(),
// //           rawTxs: [] as any[],
// //         });
// //       }
// //       const g = groups.get(card.customerId);
// //       g.transactionCount += 1;
// //       g.cardsTouched.add(card.id);
// //       if (new Date(t.createdAt) > new Date(g.lastActivityAt))
// //         g.lastActivityAt = t.createdAt;

// //       const finalAmount = parseFloat(t.finalAmount || "0");
// //       if (t.type === "recharge") g.totalRecharged += finalAmount;
// //       else if (t.type === "deduct") g.totalSpent += finalAmount;
// //       else if (t.type === "reversal") g.totalReversed += finalAmount;
// //       else if (t.type === "reissue_fee") g.totalReissueFees += finalAmount;
// //       else if (t.type === "ticket_credit") g.ticketsWon += t.amountTickets || 0;
// //       else if (t.type === "ticket_deposit")
// //         g.ticketsDeposited += t.amountTickets || 0;

// //       g.rawTxs.push(t);
// //     }

// //     let summaryRecharged = 0,
// //       summarySpent = 0,
// //       summaryReversed = 0,
// //       summaryReissueFees = 0;
// //     for (const g of groups.values()) {
// //       summaryRecharged += g.totalRecharged;
// //       summarySpent += g.totalSpent;
// //       summaryReversed += g.totalReversed;
// //       summaryReissueFees += g.totalReissueFees;
// //     }

// //     const allGroups = [...groups.values()].sort(
// //       (a, b) =>
// //         new Date(b.lastActivityAt).getTime() -
// //         new Date(a.lastActivityAt).getTime(),
// //     );
// //     const total = allGroups.length;
// //     const pageGroups = allGroups.slice((page - 1) * pageSize, page * pageSize);

// //     // Splits/reversal detail only enriched for the CURRENT PAGE's
// //     // transactions - doing this for every customer in the whole date
// //     // range upfront would be wasteful for a busy day.
// //     const customers = await Promise.all(
// //       pageGroups.map(async (g) => {
// //         const customer = customerMap.get(g.customerId);
// //         const cardsTouched = [...g.cardsTouched]
// //           .map((id) => cardMap.get(id))
// //           .filter(Boolean) as any[];
// //         const activeCard =
// //           cardsTouched.find((c) => c.status === "active") ??
// //           cardsTouched[cardsTouched.length - 1];

// //         const sortedRaw = [...g.rawTxs].sort(
// //           (a: any, b: any) =>
// //             new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
// //         );

// //         const transactions = await Promise.all(
// //           sortedRaw.map(async (t: any) => {
// //             const card = cardMap.get(t.cardId);
// //             const splits =
// //               t.paymentMode === "MIXED"
// //                 ? await paymentSplitRepository.findByTransaction(
// //                     creator.tenantId,
// //                     t.id,
// //                   )
// //                 : [];
// //             return {
// //               id: t.id,
// //               createdAt: t.createdAt,
// //               type: t.type,
// //               cardRfid: card?.rfidUid ?? "—",
// //               finalAmount: t.finalAmount,
// //               amountMain: t.amountMain,
// //               amountBonus: t.amountBonus,
// //               amountTickets: t.amountTickets,
// //               paymentMode: t.paymentMode,
// //               // NEW - which physical machine this play happened on,
// //               // so the frontend can show the actual game name instead
// //               // of a generic "Play / Deduction" label.
// //               deviceName: t.deviceId
// //                 ? (deviceMap.get(t.deviceId)?.name ?? "Unknown device")
// //                 : null,
// //               machineNo: t.deviceId
// //                 ? (deviceMap.get(t.deviceId)?.machineNo ?? null)
// //                 : null,
// //               splits: splits.map((s) => ({
// //                 paymentMode: s.paymentMode,
// //                 amount: s.amount,
// //               })),
// //               isReversed: t.isReversed,
// //               cashierName: t.cashierId
// //                 ? (userMap.get(t.cashierId) ?? "Unknown")
// //                 : "System",
// //               reversal: t.isReversed
// //                 ? {
// //                     reason: t.reversalReason,
// //                     remarks: t.reversalRemarks,
// //                     reversedAt: t.reversedAt,
// //                     reversedByName: t.reversedBy
// //                       ? (userMap.get(t.reversedBy) ?? "Unknown")
// //                       : null,
// //                   }
// //                 : null,
// //             };
// //           }),
// //         );

// //         return {
// //           customerId: g.customerId,
// //           customerName: customer?.name ?? "Unknown",
// //           customerPhone: customer?.phone ?? "—",
// //           cardRfid: activeCard?.rfidUid ?? "—",
// //           cardStatus: activeCard?.status ?? "unassigned",
// //           currentMainBalance: activeCard?.mainBalance ?? "0.00",
// //           currentBonusBalance: activeCard?.bonusBalance ?? "0.00",
// //           currentTicketBalance: activeCard?.ticketBalance ?? 0,
// //           totalRecharged: g.totalRecharged.toFixed(2),
// //           totalSpent: g.totalSpent.toFixed(2),
// //           totalReversed: g.totalReversed.toFixed(2),
// //           totalReissueFees: g.totalReissueFees.toFixed(2),
// //           ticketsWon: g.ticketsWon,
// //           ticketsDeposited: g.ticketsDeposited,
// //           transactionCount: g.transactionCount,
// //           lastActivityAt: g.lastActivityAt,
// //           multipleCardsUsed: cardsTouched.length > 1,
// //           transactions,
// //         };
// //       }),
// //     );

// //     return {
// //       summary: {
// //         totalCustomers: total,
// //         totalRecharged: summaryRecharged.toFixed(2),
// //         totalSpent: summarySpent.toFixed(2),
// //         totalReversed: summaryReversed.toFixed(2),
// //         totalReissueFees: summaryReissueFees.toFixed(2),
// //       },
// //       customers,
// //       pagination: { page, pageSize, total },
// //     };
// //   }
// //   // NEW - Customer Package Report. Full matching set fetched, then
// //   // filtered/paginated in JS (same tradeoff already accepted elsewhere
// //   // in this service) - simpler and correct when a package-type filter
// //   // is applied, since that field lives on the associated Package row,
// //   // not on customer_packages itself.
// //   async getCustomerPackageReport(
// //     creator: CreatorContext,
// //     query: CustomerPackageReportQuery,
// //   ) {
// //     const locationFilter = this.resolveLocationFilter(
// //       creator,
// //       query.locationId,
// //     );
// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);
// //     const page = query.page ?? 1;
// //     const pageSize = query.pageSize ?? 25;

// //     const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
// //     if (locationFilter) where.locationId = locationFilter;

// //     const allRecords = await customerPackageRepository.findAllForReport(
// //       creator.tenantId,
// //       where,
// //     );
// //     const filtered = query.packageType
// //       ? allRecords.filter((r: any) => r.Package?.type === query.packageType)
// //       : allRecords;

// //     const total = filtered.length;
// //     if (total === 0) {
// //       return {
// //         summary: {
// //           totalAssigned: 0,
// //           totalRevenue: "0.00",
// //           totalBonusCredited: "0.00",
// //           byType: {},
// //         },
// //         assignments: [],
// //         pagination: { page, pageSize, total: 0 },
// //       };
// //     }

// //     const sorted = [...filtered].sort(
// //       (a: any, b: any) =>
// //         new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
// //     );
// //     const pageRecords = sorted.slice((page - 1) * pageSize, page * pageSize);

// //     const customerIds = [...new Set(pageRecords.map((r: any) => r.customerId))];
// //     const cardIds = [
// //       ...new Set(pageRecords.map((r: any) => r.cardId).filter(Boolean)),
// //     ];
// //     const staffIds = [
// //       ...new Set(pageRecords.map((r: any) => r.assignedBy).filter(Boolean)),
// //     ];
// //     const locationIds = [...new Set(pageRecords.map((r: any) => r.locationId))];

// //     const [customers, cards, staff, locations] = await Promise.all([
// //       customerIds.length
// //         ? Customer.findAll({ where: { id: customerIds } })
// //         : Promise.resolve([]),
// //       cardIds.length
// //         ? Card.findAll({ where: { id: cardIds } })
// //         : Promise.resolve([]),
// //       staffIds.length
// //         ? User.findAll({ where: { id: staffIds } })
// //         : Promise.resolve([]),
// //       Promise.all(
// //         locationIds.map((id: string) =>
// //           locationRepository.findByIdForTenant(creator.tenantId, id),
// //         ),
// //       ),
// //     ]);
// //     const customerMap = new Map(customers.map((c) => [c.id, c]));
// //     const cardMap = new Map(cards.map((c) => [c.id, c]));
// //     const staffMap = new Map(staff.map((u) => [u.id, u.name]));
// //     const locationMap = new Map(
// //       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
// //     );

// //     const assignments = pageRecords.map((r: any) => ({
// //       id: r.id,
// //       createdAt: r.createdAt,
// //       packageName: r.Package?.name ?? "Unknown",
// //       packageType: r.Package?.type ?? "other",
// //       customerName: customerMap.get(r.customerId)?.name ?? "Unknown",
// //       customerPhone: customerMap.get(r.customerId)?.phone ?? "—",
// //       cardRfid: r.cardId ? (cardMap.get(r.cardId)?.rfidUid ?? "—") : "—",
// //       locationName: locationMap.get(r.locationId) ?? "—",
// //       assignedByName: r.assignedBy
// //         ? (staffMap.get(r.assignedBy) ?? "Unknown")
// //         : "System",
// //       amountPaid: r.amountPaid,
// //       bonusCredited: r.bonusCredited,
// //       guestCount: r.guestCount,
// //       durationHours: r.durationHours,
// //       expiresAt: r.expiresAt,
// //       status: r.status,
// //     }));

// //     let totalRevenue = 0,
// //       totalBonus = 0;
// //     const byType: Record<string, { count: number; revenue: number }> = {};
// //     for (const r of filtered as any[]) {
// //       totalRevenue += parseFloat(r.amountPaid || "0");
// //       totalBonus += parseFloat(r.bonusCredited || "0");
// //       const type = r.Package?.type ?? "other";
// //       if (!byType[type]) byType[type] = { count: 0, revenue: 0 };
// //       byType[type].count += 1;
// //       byType[type].revenue += parseFloat(r.amountPaid || "0");
// //     }
// //     const byTypeFormatted = Object.fromEntries(
// //       Object.entries(byType).map(([k, v]) => [
// //         k,
// //         { count: v.count, revenue: v.revenue.toFixed(2) },
// //       ]),
// //     );

// //     return {
// //       summary: {
// //         totalAssigned: total,
// //         totalRevenue: totalRevenue.toFixed(2),
// //         totalBonusCredited: totalBonus.toFixed(2),
// //         byType: byTypeFormatted,
// //       },
// //       assignments,
// //       pagination: { page, pageSize, total },
// //     };
// //   }

// //   // NEW - shows the full ticket story in one place: tickets credited
// //   // (won on the machines, tap-to-add) AND tickets redeemed (spent at
// //   // the prize counter). For every redeem row, resolves referenceId
// //   // ("redemption-{id}") back to the real RedemptionItem rows, the
// //   // same "follow the reference back to a real row" technique
// //   // getLostCardReport already uses for feeTransactionId - so this
// //   // shows the ACTUAL prizes given out, not just a ticket count.
// //   async getTokenRedeemReport(
// //     creator: CreatorContext,
// //     query: TokenRedeemReportQuery,
// //   ) {
// //     const locationFilter = this.resolveLocationFilter(
// //       creator,
// //       query.locationId,
// //     );

// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);
// //     const page = query.page ?? 1;
// //     const pageSize = query.pageSize ?? 50;

// //     const where: any = {
// //       type:
// //         query.direction === "credit"
// //           ? "ticket_credit"
// //           : query.direction === "redeem"
// //             ? "ticket_redeem"
// //             : { [Op.in]: ["ticket_credit", "ticket_redeem"] },
// //       createdAt: { [Op.between]: [startDate, endDate] },
// //     };
// //     if (locationFilter) where.locationId = locationFilter;

// //     const [rows, total] = await Promise.all([
// //       walletTransactionRepository.findForReport(
// //         creator.tenantId,
// //         where,
// //         pageSize,
// //         (page - 1) * pageSize,
// //       ),
// //       walletTransactionRepository.countForReport(creator.tenantId, where),
// //     ]);

// //     const cardIds = [...new Set(rows.map((r) => r.cardId))];
// //     const cards = cardIds.length
// //       ? await Card.findAll({ where: { id: cardIds } })
// //       : [];
// //     const cardMap = new Map(cards.map((c) => [c.id, c]));

// //     const customerIds = [
// //       ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
// //     ] as string[];
// //     const customers = customerIds.length
// //       ? await Customer.findAll({ where: { id: customerIds } })
// //       : [];
// //     const customerMap = new Map(customers.map((c) => [c.id, c]));

// //     const locationIds = [...new Set(rows.map((r) => r.locationId))];
// //     const locations = await Promise.all(
// //       locationIds.map((id) =>
// //         locationRepository.findByIdForTenant(creator.tenantId, id),
// //       ),
// //     );
// //     const locationMap = new Map(
// //       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
// //     );

// //     const staffIds = [
// //       ...new Set(rows.map((r) => r.cashierId).filter(Boolean)),
// //     ] as string[];
// //     const users = staffIds.length
// //       ? await User.findAll({ where: { id: staffIds } })
// //       : [];
// //     const userMap = new Map(users.map((u) => [u.id, u.name]));

// //     const redemptionIds = rows
// //       .filter((r) => r.type === "ticket_redeem")
// //       .map((r) => r.referenceId.replace("redemption-", ""));
// //     const redemptionItems = redemptionIds.length
// //       ? await RedemptionItem.findAll({
// //           where: { redemptionId: { [Op.in]: redemptionIds } },
// //         })
// //       : [];
// //     const itemsByRedemptionId = new Map<string, any[]>();
// //     for (const item of redemptionItems as any[]) {
// //       const list = itemsByRedemptionId.get(item.redemptionId) ?? [];
// //       list.push(item);
// //       itemsByRedemptionId.set(item.redemptionId, list);
// //     }

// //     const detailedRows = rows.map((r) => {
// //       const card = cardMap.get(r.cardId);
// //       const customer = card?.customerId
// //         ? customerMap.get(card.customerId)
// //         : null;
// //       const redemptionId =
// //         r.type === "ticket_redeem"
// //           ? r.referenceId.replace("redemption-", "")
// //           : null;
// //       const prizes = redemptionId
// //         ? (itemsByRedemptionId.get(redemptionId) ?? []).map((i: any) => ({
// //             prizeName: i.prizeName,
// //             qty: i.qty,
// //             ticketCost: i.ticketCost,
// //           }))
// //         : [];

// //       return {
// //         id: r.id,
// //         createdAt: r.createdAt,
// //         type: r.type,
// //         amountTickets: r.amountTickets,
// //         balanceAfterTickets: r.balanceAfterTickets,
// //         customerId: customer?.id ?? null,
// //         customerName: customer?.name ?? "—",
// //         customerPhone: customer?.phone ?? "—",
// //         cardId: card?.id ?? null,
// //         rfidUid: card?.rfidUid ?? "—",
// //         locationName: locationMap.get(r.locationId) ?? "—",
// //         staffName: r.cashierId
// //           ? (userMap.get(r.cashierId) ?? "Unknown")
// //           : "System",
// //         prizes,
// //       };
// //     });

// //     const allMatching = await walletTransactionRepository.findAllForReport(
// //       creator.tenantId,
// //       where,
// //     );
// //     const totalCredited = allMatching
// //       .filter((r) => r.type === "ticket_credit")
// //       .reduce((sum, r) => sum + r.amountTickets, 0);
// //     const totalRedeemed = allMatching
// //       .filter((r) => r.type === "ticket_redeem")
// //       .reduce((sum, r) => sum + r.amountTickets, 0);

// //     return {
// //       summary: {
// //         totalCredited,
// //         totalRedeemed,
// //         netTickets: totalCredited - totalRedeemed,
// //         transactionCount: allMatching.length,
// //       },
// //       transactions: detailedRows,
// //       pagination: { page, pageSize, total },
// //     };
// //   }

// //   // NEW - shows BOTH halves of direct selling in one report: a prize
// //   // handed over for cash instead of tickets, and a plain inventory
// //   // item sold outright. Summary breaks revenue down by which of the
// //   // two it actually came from, since that's what tells a manager
// //   // whether this feature is mostly saving lost redemption sales,
// //   // mostly moving inventory, or a genuine mix.
// //   async getDirectSaleReport(
// //     creator: CreatorContext,
// //     query: DirectSaleReportQuery,
// //   ) {
// //     const locationFilter = this.resolveLocationFilter(
// //       creator,
// //       query.locationId,
// //     );

// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);
// //     const page = query.page ?? 1;
// //     const pageSize = query.pageSize ?? 50;

// //     const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
// //     if (locationFilter) where.locationId = locationFilter;
// //     if (query.paymentMode) where.paymentMode = query.paymentMode;

// //     const itemInclude: any = { model: DirectSaleItem };
// //     if (query.source === "prize") {
// //       itemInclude.where = { prizeId: { [Op.ne]: null } };
// //       itemInclude.required = true;
// //     } else if (query.source === "inventory") {
// //       itemInclude.where = { inventoryItemId: { [Op.ne]: null } };
// //       itemInclude.required = true;
// //     }

// //     const [rows, total] = await Promise.all([
// //       // FIXED - same typing gap as the count() call below: distinct
// //       // is a valid Sequelize findAll() option at runtime, but this
// //       // model's generated FindOptions type doesn't include it either.
// //       DirectSale.findAll({
// //         where,
// //         include: [itemInclude],
// //         order: [["createdAt", "DESC"]],
// //         limit: pageSize,
// //         offset: (page - 1) * pageSize,
// //         distinct: true,
// //       } as any),
// //       // FIXED - distinct/col are valid Sequelize count() options at
// //       // runtime, but this model's generated TypeScript typings
// //       // (InferAttributes-based) don't include them in the count-
// //       // specific options type, causing a compile error. Same "cast
// //       // past a typing gap Sequelize itself doesn't fully cover"
// //       // pattern already used elsewhere in this codebase.
// //       DirectSale.count({
// //         where,
// //         include: query.source ? [{ ...itemInclude, attributes: [] }] : [],
// //         distinct: true,
// //         col: "id",
// //       } as any),
// //     ]);

// //     const customerIds = [
// //       ...new Set(rows.map((r: any) => r.customerId).filter(Boolean)),
// //     ] as string[];
// //     const customers = customerIds.length
// //       ? await Customer.findAll({ where: { id: customerIds } })
// //       : [];
// //     const customerMap = new Map(customers.map((c) => [c.id, c]));

// //     const cashierIds = [
// //       ...new Set(rows.map((r: any) => r.cashierId)),
// //     ] as string[];
// //     const users = cashierIds.length
// //       ? await User.findAll({ where: { id: cashierIds } })
// //       : [];
// //     const userMap = new Map(users.map((u) => [u.id, u.name]));

// //     const locationIds = [...new Set(rows.map((r: any) => r.locationId))];
// //     const locations = await Promise.all(
// //       locationIds.map((id) =>
// //         locationRepository.findByIdForTenant(creator.tenantId, id),
// //       ),
// //     );
// //     const locationMap = new Map(
// //       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
// //     );

// //     const detailedRows = rows.map((r: any) => {
// //       const customer = r.customerId ? customerMap.get(r.customerId) : null;
// //       const items = (r.DirectSaleItems ?? []).map((i: any) => ({
// //         itemName: i.itemName,
// //         source: i.prizeId ? "prize" : "inventory",
// //         qty: i.qty,
// //         unitPrice: i.unitPrice,
// //         lineTotal: i.lineTotal,
// //       }));
// //       return {
// //         id: r.id,
// //         createdAt: r.createdAt,
// //         totalAmount: r.totalAmount,
// //         paymentMode: r.paymentMode,
// //         receiptNumber: r.receiptNumber,
// //         notes: r.notes,
// //         customerId: r.customerId,
// //         customerName: customer?.name ?? null,
// //         customerPhone: customer?.phone ?? null,
// //         locationName: locationMap.get(r.locationId) ?? "—",
// //         cashierName: userMap.get(r.cashierId) ?? "Unknown",
// //         items,
// //       };
// //     });

// //     const allMatching = await DirectSale.findAll({
// //       where,
// //       include: [
// //         query.source
// //           ? { model: DirectSaleItem, where: itemInclude.where, required: true }
// //           : { model: DirectSaleItem },
// //       ],
// //     });

// //     let prizeRevenue = 0;
// //     let inventoryRevenue = 0;
// //     for (const sale of allMatching as any[]) {
// //       for (const item of sale.DirectSaleItems ?? []) {
// //         const lineTotal = parseFloat(item.lineTotal);
// //         if (item.prizeId) prizeRevenue += lineTotal;
// //         else inventoryRevenue += lineTotal;
// //       }
// //     }
// //     const totalRevenue = allMatching.reduce(
// //       (sum, r: any) => sum + parseFloat(r.totalAmount),
// //       0,
// //     );

// //     return {
// //       summary: {
// //         saleCount: allMatching.length,
// //         totalRevenue: totalRevenue.toFixed(2),
// //         prizeRevenue: prizeRevenue.toFixed(2),
// //         inventoryRevenue: inventoryRevenue.toFixed(2),
// //         averageSale:
// //           allMatching.length > 0
// //             ? (totalRevenue / allMatching.length).toFixed(2)
// //             : "0.00",
// //       },
// //       sales: detailedRows,
// //       pagination: { page, pageSize, total },
// //     };
// //   }
// //   // NEW - Card Reversal Report. Every transaction that has EVER been
// //   // reversed, filtered by when the reversal itself happened
// //   // (reversedAt), not when the original transaction happened - this
// //   // is an audit trail of reversal ACTIVITY in the selected range, not
// //   // "transactions from this range that later got reversed." Reuses
// //   // walletTransactionRepository's generic report helpers, same as
// //   // getPaymentReport above.
// //   async getCardReversalReport(
// //     creator: CreatorContext,
// //     query: CardReversalReportQuery,
// //   ) {
// //     const locationFilter = this.resolveLocationFilter(
// //       creator,
// //       query.locationId,
// //     );

// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);
// //     const page = query.page ?? 1;
// //     const pageSize = query.pageSize ?? 50;

// //     const where: any = {
// //       isReversed: true,
// //       reversedAt: { [Op.between]: [startDate, endDate] },
// //     };
// //     if (locationFilter) where.locationId = locationFilter;
// //     if (query.reason) where.reversalReason = query.reason;
// //     if (query.reversedBy) where.reversedBy = query.reversedBy;

// //     const [rows, total] = await Promise.all([
// //       walletTransactionRepository.findForReport(
// //         creator.tenantId,
// //         where,
// //         pageSize,
// //         (page - 1) * pageSize,
// //       ),
// //       walletTransactionRepository.countForReport(creator.tenantId, where),
// //     ]);

// //     const cardIds = [...new Set(rows.map((r) => r.cardId))];
// //     const cards = cardIds.length
// //       ? await Card.findAll({ where: { id: cardIds } })
// //       : [];
// //     const cardMap = new Map(cards.map((c) => [c.id, c]));

// //     const customerIds = [
// //       ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
// //     ] as string[];
// //     const customers = customerIds.length
// //       ? await Customer.findAll({ where: { id: customerIds } })
// //       : [];
// //     const customerMap = new Map(customers.map((c) => [c.id, c]));

// //     const deviceIds = [
// //       ...new Set(rows.map((r: any) => r.deviceId).filter(Boolean)),
// //     ] as string[];
// //     const devices = deviceIds.length
// //       ? await Device.findAll({
// //           where: { id: deviceIds },
// //           attributes: ["id", "name", "machineNo"],
// //         })
// //       : [];
// //     const deviceMap = new Map(devices.map((d) => [d.id, d]));

// //     const reversedByIds = [
// //       ...new Set(rows.map((r: any) => r.reversedBy).filter(Boolean)),
// //     ] as string[];
// //     const users = reversedByIds.length
// //       ? await User.findAll({ where: { id: reversedByIds } })
// //       : [];
// //     const userMap = new Map(users.map((u) => [u.id, u.name]));

// //     const locationIds = [...new Set(rows.map((r) => r.locationId))];
// //     const locations = await Promise.all(
// //       locationIds.map((id) =>
// //         locationRepository.findByIdForTenant(creator.tenantId, id),
// //       ),
// //     );
// //     const locationMap = new Map(
// //       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
// //     );

// //     const detailedRows = rows.map((r: any) => {
// //       const card = cardMap.get(r.cardId);
// //       const customer = card?.customerId
// //         ? customerMap.get(card.customerId)
// //         : null;
// //       const device = r.deviceId ? deviceMap.get(r.deviceId) : null;
// //       return {
// //         id: r.id,
// //         originalType: r.type,
// //         createdAt: r.createdAt,
// //         finalAmount: r.finalAmount,
// //         amountMain: r.amountMain,
// //         amountBonus: r.amountBonus,
// //         amountTickets: r.amountTickets,
// //         cardRfid: card?.rfidUid ?? "—",
// //         customerName: customer?.name ?? "Unknown",
// //         customerPhone: customer?.phone ?? "—",
// //         deviceName: device?.name ?? null,
// //         machineNo: device?.machineNo ?? null,
// //         locationName: locationMap.get(r.locationId) ?? "—",
// //         reversalReason: r.reversalReason,
// //         reversalRemarks: r.reversalRemarks,
// //         reversedAt: r.reversedAt,
// //         reversedByName: r.reversedBy
// //           ? (userMap.get(r.reversedBy) ?? "Unknown")
// //           : "Unknown",
// //       };
// //     });

// //     // Summary reflects the FULL filtered range, same pattern every
// //     // other report in this file follows.
// //     const allMatching = await walletTransactionRepository.findAllForReport(
// //       creator.tenantId,
// //       where,
// //     );
// //     const byReason: Record<string, number> = {
// //       wrong_package: 0,
// //       cashier_error: 0,
// //       customer_changed_mind: 0,
// //       duplicate_charge: 0,
// //       other: 0,
// //     };
// //     let totalAmountReversed = 0;
// //     const byStaffCount = new Map<string, number>();
// //     for (const t of allMatching as any[]) {
// //       const reason = t.reversalReason ?? "other";
// //       byReason[reason] = (byReason[reason] ?? 0) + 1;
// //       totalAmountReversed += parseFloat(t.finalAmount || "0");
// //       if (t.reversedBy) {
// //         byStaffCount.set(
// //           t.reversedBy,
// //           (byStaffCount.get(t.reversedBy) ?? 0) + 1,
// //         );
// //       }
// //     }
// //     const staffIdsForSummary = [...byStaffCount.keys()];
// //     const staffUsers = staffIdsForSummary.length
// //       ? await User.findAll({ where: { id: staffIdsForSummary } })
// //       : [];
// //     const staffNameMap = new Map(staffUsers.map((u) => [u.id, u.name]));
// //     const byStaff = [...byStaffCount.entries()]
// //       .map(([id, count]) => ({
// //         staffId: id,
// //         staffName: staffNameMap.get(id) ?? "Unknown",
// //         count,
// //       }))
// //       .sort((a, b) => b.count - a.count);

// //     return {
// //       summary: {
// //         totalReversals: allMatching.length,
// //         totalAmountReversed: totalAmountReversed.toFixed(2),
// //         byReason,
// //         byStaff,
// //       },
// //       reversals: detailedRows,
// //       pagination: { page, pageSize, total },
// //     };
// //   }
// //   // NEW - VIP Customer Report. Every customer currently flagged
// //   // isVip: true (set by evaluateVipStatusWithinTransaction whenever a
// //   // single recharge crosses the branch's vipThreshold), with their
// //   // spending pattern over the selected date range. Location scoping
// //   // filters WHICH customers show up (their registered branch), not
// //   // which transactions count - a VIP customer's activity across any
// //   // branch they've played at still shows in their own row.
// //   async getVipCustomerReport(
// //     creator: CreatorContext,
// //     query: VipCustomerReportQuery,
// //   ) {
// //     const locationFilter = this.resolveLocationFilter(
// //       creator,
// //       query.locationId,
// //     );
// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);
// //     const page = query.page ?? 1;
// //     const pageSize = query.pageSize ?? 25;

// //     const customerWhere: any = { tenantId: creator.tenantId, isVip: true };
// //     if (locationFilter) customerWhere.locationId = { [Op.in]: locationFilter };

// //     let vipCustomers = await Customer.findAll({ where: customerWhere });

// //     if (query.search) {
// //       const term = query.search.toLowerCase();
// //       vipCustomers = vipCustomers.filter(
// //         (c) =>
// //           (c.name ?? "").toLowerCase().includes(term) ||
// //           (c.phone ?? "").includes(term),
// //       );
// //     }

// //     const total = vipCustomers.length;
// //     if (total === 0) {
// //       return {
// //         summary: {
// //           totalVipCustomers: 0,
// //           totalRechargedInRange: "0.00",
// //           totalSpentInRange: "0.00",
// //         },
// //         customers: [],
// //         pagination: { page, pageSize, total: 0 },
// //       };
// //     }

// //     const sorted = [...vipCustomers].sort((a, b) =>
// //       (a.name ?? "").localeCompare(b.name ?? ""),
// //     );
// //     const pageCustomers = sorted.slice((page - 1) * pageSize, page * pageSize);
// //     const pageCustomerIds = pageCustomers.map((c) => c.id);

// //     const cards = await Card.findAll({
// //       where: { customerId: { [Op.in]: pageCustomerIds } },
// //     });
// //     const cardIds = cards.map((c) => c.id);
// //     const cardsByCustomer = new Map<string, any[]>();
// //     for (const c of cards) {
// //       if (!c.customerId) continue;
// //       const list = cardsByCustomer.get(c.customerId) ?? [];
// //       list.push(c);
// //       cardsByCustomer.set(c.customerId, list);
// //     }

// //     const txWhere: any = {
// //       cardId: { [Op.in]: cardIds },
// //       createdAt: { [Op.between]: [startDate, endDate] },
// //     };
// //     const txs = cardIds.length
// //       ? await walletTransactionRepository.findAllForReport(
// //           creator.tenantId,
// //           txWhere,
// //         )
// //       : [];
// //     const txsByCard = new Map<string, any[]>();
// //     for (const t of txs) {
// //       const list = txsByCard.get(t.cardId) ?? [];
// //       list.push(t);
// //       txsByCard.set(t.cardId, list);
// //     }

// //     const locationIds = [
// //       ...new Set(pageCustomers.map((c) => c.locationId).filter(Boolean)),
// //     ] as string[];
// //     const locations = await Promise.all(
// //       locationIds.map((id) =>
// //         locationRepository.findByIdForTenant(creator.tenantId, id),
// //       ),
// //     );
// //     const locationMap = new Map(
// //       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
// //     );

// //     let summaryRecharged = 0;
// //     let summarySpent = 0;

// //     const customersResult = pageCustomers
// //       .map((c) => {
// //         const myCards = cardsByCustomer.get(c.id) ?? [];
// //         const activeCard =
// //           myCards.find((cc) => cc.status === "active") ??
// //           myCards[myCards.length - 1];

// //         let recharged = 0;
// //         let spent = 0;
// //         let lastActivityAt: Date | null = null;
// //         for (const card of myCards) {
// //           const cardTxs = txsByCard.get(card.id) ?? [];
// //           for (const t of cardTxs) {
// //             const amt = parseFloat(t.finalAmount || "0");
// //             if (t.type === "recharge") recharged += amt;
// //             else if (t.type === "deduct") spent += amt;
// //             if (
// //               !lastActivityAt ||
// //               new Date(t.createdAt) > new Date(lastActivityAt)
// //             ) {
// //               lastActivityAt = t.createdAt;
// //             }
// //           }
// //         }
// //         summaryRecharged += recharged;
// //         summarySpent += spent;

// //         return {
// //           customerId: c.id,
// //           customerName: c.name,
// //           customerPhone: c.phone,
// //           locationName: c.locationId
// //             ? (locationMap.get(c.locationId) ?? "—")
// //             : "—",
// //           cardRfid: activeCard?.rfidUid ?? "—",
// //           currentMainBalance: activeCard?.mainBalance ?? "0.00",
// //           currentBonusBalance: activeCard?.bonusBalance ?? "0.00",
// //           currentTicketBalance: activeCard?.ticketBalance ?? 0,
// //           totalRechargedInRange: recharged.toFixed(2),
// //           totalSpentInRange: spent.toFixed(2),
// //           lastActivityAt,
// //         };
// //       })
// //       .sort(
// //         (a, b) => Number(b.totalSpentInRange) - Number(a.totalSpentInRange),
// //       );

// //     return {
// //       summary: {
// //         totalVipCustomers: total,
// //         totalRechargedInRange: summaryRecharged.toFixed(2),
// //         totalSpentInRange: summarySpent.toFixed(2),
// //       },
// //       customers: customersResult,
// //       pagination: { page, pageSize, total },
// //     };
// //   }
// //   // NEW - Peak Hours Report. Groups every paid play by the hour of
// //   // day it happened in, answering "when is the floor busiest" for
// //   // staffing decisions. Scoped to type: "deduct" only (a play), not
// //   // recharges/reversals - "when are people playing" is a different
// //   // question from "when do we collect payments."
// //   async getPeakHoursReport(
// //     creator: CreatorContext,
// //     query: { startDate: string; endDate: string; locationId?: string },
// //   ) {
// //     const locationFilter = this.resolveLocationFilter(
// //       creator,
// //       query.locationId,
// //     );
// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);

// //     const where: any = {
// //       type: "deduct",
// //       createdAt: { [Op.between]: [startDate, endDate] },
// //     };
// //     if (locationFilter) where.locationId = locationFilter;

// //     const txs = await walletTransactionRepository.findAllForReport(
// //       creator.tenantId,
// //       where,
// //     );

// //     // 24 buckets, one per hour of day (0-23), aggregated across every
// //     // day in the range - "6 PM is busy" regardless of which specific
// //     // date it fell on.
// //     const hourly = Array.from({ length: 24 }, (_, hour) => ({
// //       hour,
// //       totalPlays: 0,
// //       totalRevenue: 0,
// //     }));

// //     for (const t of txs as any[]) {
// //       // FIXED - was `new Date(t.createdAt).getHours()`, which reads
// //       // the hour in the SERVER's own timezone (UTC on Railway), not
// //       // IST - a 9 PM IST sale was bucketed as 3 PM, and anything in
// //       // the first ~5.5 hours of the IST day rolled onto the wrong
// //       // hour-of-day bucket entirely. istHour (date.util.ts) is the
// //       // correct, IST-aware equivalent.
// //       const hour = istHour(new Date(t.createdAt));
// //       hourly[hour].totalPlays += 1;
// //       hourly[hour].totalRevenue += parseFloat(t.finalAmount || "0");
// //     }

// //     const formatted = hourly.map((h) => ({
// //       hour: h.hour,
// //       label: this.formatHourLabel(h.hour),
// //       totalPlays: h.totalPlays,
// //       totalRevenue: Number(h.totalRevenue.toFixed(2)),
// //     }));

// //     const peakHour = [...formatted].sort(
// //       (a, b) => b.totalPlays - a.totalPlays,
// //     )[0];

// //     // Also break down by day-of-week (0=Sunday...6=Saturday) - useful
// //     // for "are weekends busier than weekdays" at a glance, without a
// //     // separate endpoint.
// //     const dayOfWeek = Array.from({ length: 7 }, (_, day) => ({
// //       day,
// //       label: [
// //         "Sunday",
// //         "Monday",
// //         "Tuesday",
// //         "Wednesday",
// //         "Thursday",
// //         "Friday",
// //         "Saturday",
// //       ][day],
// //       totalPlays: 0,
// //       totalRevenue: 0,
// //     }));
// //     for (const t of txs as any[]) {
// //       // FIXED - was `new Date(t.createdAt).getDay()`, same UTC-vs-IST
// //       // bug as the hourly bucketing above: a 1 AM IST Tuesday
// //       // transaction is 7:30 PM UTC Monday, so getDay() was silently
// //       // attributing early-morning sales to the PREVIOUS calendar day.
// //       const day = istDayOfWeek(new Date(t.createdAt));
// //       dayOfWeek[day].totalPlays += 1;
// //       dayOfWeek[day].totalRevenue += parseFloat(t.finalAmount || "0");
// //     }
// //     const dayOfWeekFormatted = dayOfWeek.map((d) => ({
// //       ...d,
// //       totalRevenue: Number(d.totalRevenue.toFixed(2)),
// //     }));

// //     return {
// //       summary: {
// //         totalPlays: txs.length,
// //         totalRevenue: Number(
// //           (txs as any[])
// //             .reduce((sum, t) => sum + parseFloat(t.finalAmount || "0"), 0)
// //             .toFixed(2),
// //         ),
// //         peakHour: peakHour
// //           ? { label: peakHour.label, totalPlays: peakHour.totalPlays }
// //           : null,
// //       },
// //       hourly: formatted,
// //       dayOfWeek: dayOfWeekFormatted,
// //     };
// //   }

// //   private formatHourLabel(hour: number): string {
// //     const period = hour < 12 ? "AM" : "PM";
// //     const display = hour % 12 === 0 ? 12 : hour % 12;
// //     return `${display} ${period}`;
// //   }
// //   // NEW - Staff Performance Report. Aggregates every staff-initiated
// //   // transaction (cashierId present - excludes system-generated
// //   // "deduct" rows from device taps, which have no cashier) by who
// //   // processed it. Pagination is over the STAFF list, not raw
// //   // transactions - same reasoning as Game Report's per-device
// //   // pagination: the aggregated array is bounded by staff count (tens,
// //   // not thousands), so slicing in memory after one query is both
// //   // correct and cheap.
// //   async getStaffPerformanceReport(
// //     creator: CreatorContext,
// //     query: StaffPerformanceReportQuery,
// //   ) {
// //     const locationFilter = this.resolveLocationFilter(
// //       creator,
// //       query.locationId,
// //     );
// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);
// //     const page = query.page ?? 1;
// //     const pageSize = query.pageSize ?? 25;

// //     const emptyResult = {
// //       summary: { totalStaff: 0, totalCollection: "0.00", totalTransactions: 0 },
// //       staff: [] as any[],
// //       pagination: { total: 0, page, pageSize, totalPages: 1 },
// //     };

// //     const where: any = {
// //       cashierId: { [Op.ne]: null },
// //       createdAt: { [Op.between]: [startDate, endDate] },
// //     };
// //     if (locationFilter) where.locationId = locationFilter;

// //     const txs = await walletTransactionRepository.findAllForReport(
// //       creator.tenantId,
// //       where,
// //     );

// //     // Separately fetch reversals PERFORMED by staff in this range -
// //     // a different action (reversedBy) from the transactions above
// //     // (cashierId), so it needs its own query rather than being
// //     // folded into the same where clause.
// //     const reversalWhere: any = {
// //       isReversed: true,
// //       reversedBy: { [Op.ne]: null },
// //       reversedAt: { [Op.between]: [startDate, endDate] },
// //     };
// //     if (locationFilter) reversalWhere.locationId = locationFilter;
// //     const reversalTxs = await walletTransactionRepository.findAllForReport(
// //       creator.tenantId,
// //       reversalWhere,
// //     );

// //     if (txs.length === 0 && reversalTxs.length === 0) return emptyResult;

// //     const groups = new Map<string, any>();
// //     const ensureGroup = (staffId: string, fallbackDate: Date) => {
// //       if (!groups.has(staffId)) {
// //         groups.set(staffId, {
// //           staffId,
// //           transactionCount: 0,
// //           totalCollection: 0,
// //           rechargeCount: 0,
// //           rechargeAmount: 0,
// //           reissueCount: 0,
// //           reissueFeeAmount: 0,
// //           ticketsAdded: 0,
// //           reversalsPerformed: 0,
// //           lastActivityAt: fallbackDate,
// //         });
// //       }
// //       return groups.get(staffId);
// //     };

// //     for (const t of txs as any[]) {
// //       const g = ensureGroup(t.cashierId, t.createdAt);
// //       g.transactionCount += 1;
// //       const amt = parseFloat(t.finalAmount || "0");
// //       if (new Date(t.createdAt) > new Date(g.lastActivityAt)) {
// //         g.lastActivityAt = t.createdAt;
// //       }
// //       if (t.type === "recharge") {
// //         g.rechargeCount += 1;
// //         g.rechargeAmount += amt;
// //         g.totalCollection += amt;
// //       } else if (t.type === "reissue_fee") {
// //         g.reissueCount += 1;
// //         g.reissueFeeAmount += amt;
// //         g.totalCollection += amt;
// //       } else if (t.type === "ticket_credit") {
// //         g.ticketsAdded += t.amountTickets || 0;
// //       }
// //     }

// //     for (const t of reversalTxs as any[]) {
// //       const g = ensureGroup(t.reversedBy, t.reversedAt);
// //       g.reversalsPerformed += 1;
// //       if (new Date(t.reversedAt) > new Date(g.lastActivityAt)) {
// //         g.lastActivityAt = t.reversedAt;
// //       }
// //     }

// //     const staffIds = [...groups.keys()];
// //     const users = staffIds.length
// //       ? await User.findAll({ where: { id: staffIds } })
// //       : [];
// //     const userMap = new Map(users.map((u) => [u.id, u.name]));

// //     const allStaff = [...groups.values()]
// //       .map((g) => ({
// //         staffId: g.staffId,
// //         staffName: userMap.get(g.staffId) ?? "Unknown",
// //         transactionCount: g.transactionCount,
// //         totalCollection: Number(g.totalCollection.toFixed(2)),
// //         rechargeCount: g.rechargeCount,
// //         rechargeAmount: Number(g.rechargeAmount.toFixed(2)),
// //         reissueCount: g.reissueCount,
// //         reissueFeeAmount: Number(g.reissueFeeAmount.toFixed(2)),
// //         ticketsAdded: g.ticketsAdded,
// //         reversalsPerformed: g.reversalsPerformed,
// //         lastActivityAt: g.lastActivityAt,
// //       }))
// //       .sort((a, b) => b.totalCollection - a.totalCollection);

// //     const total = allStaff.length;
// //     const totalPages = Math.max(1, Math.ceil(total / pageSize));
// //     const staff = allStaff.slice((page - 1) * pageSize, page * pageSize);

// //     return {
// //       summary: {
// //         totalStaff: allStaff.length,
// //         totalCollection: allStaff
// //           .reduce((sum, s) => sum + s.totalCollection, 0)
// //           .toFixed(2),
// //         totalTransactions: allStaff.reduce(
// //           (sum, s) => sum + s.transactionCount,
// //           0,
// //         ),
// //       },
// //       staff,
// //       pagination: { total, page, pageSize, totalPages },
// //     };
// //   }

// //   // NEW - Branch Comparison Report. Every branch the caller can see
// //   // (all branches tenant-wide for tenant_super_admin, only their
// //   // assigned branches for location_admin), WITH zero-activity
// //   // branches still included - a branch that genuinely had no plays
// //   // this range is itself a useful signal, not something to silently
// //   // omit from the comparison. Pagination is over the branch list,
// //   // which for any real tenant is small (tens at most).
// //   async getBranchComparisonReport(
// //     creator: CreatorContext,
// //     query: BranchComparisonReportQuery,
// //   ) {
// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);
// //     const page = query.page ?? 1;
// //     const pageSize = query.pageSize ?? 25;

// //     const locationWhere: any = { tenantId: creator.tenantId };
// //     if (creator.role !== "tenant_super_admin") {
// //       locationWhere.id = { [Op.in]: creator.locationIds };
// //     }
// //     const allLocations = await Location.findAll({ where: locationWhere });

// //     if (allLocations.length === 0) {
// //       return {
// //         summary: { totalBranches: 0, totalRevenue: "0.00", totalPlays: 0 },
// //         branches: [],
// //         pagination: { total: 0, page, pageSize, totalPages: 1 },
// //       };
// //     }

// //     const locationIds = allLocations.map((l) => l.id);
// //     const where: any = {
// //       locationId: { [Op.in]: locationIds },
// //       createdAt: { [Op.between]: [startDate, endDate] },
// //     };
// //     const txs = await walletTransactionRepository.findAllForReport(
// //       creator.tenantId,
// //       where,
// //     );

// //     const stats = new Map<
// //       string,
// //       {
// //         totalPlays: number;
// //         totalRevenue: number;
// //         totalRecharged: number;
// //         uniqueCustomers: Set<string>;
// //       }
// //     >();
// //     for (const loc of allLocations) {
// //       stats.set(loc.id, {
// //         totalPlays: 0,
// //         totalRevenue: 0,
// //         totalRecharged: 0,
// //         uniqueCustomers: new Set(),
// //       });
// //     }
// //     for (const t of txs as any[]) {
// //       const s = stats.get(t.locationId);
// //       if (!s) continue;
// //       const amt = parseFloat(t.finalAmount || "0");
// //       if (t.type === "deduct") {
// //         s.totalPlays += 1;
// //         s.totalRevenue += amt;
// //         s.uniqueCustomers.add(t.cardId);
// //       } else if (t.type === "recharge") {
// //         s.totalRecharged += amt;
// //       }
// //     }

// //     const allBranches = allLocations
// //       .map((loc) => {
// //         const s = stats.get(loc.id)!;
// //         return {
// //           locationId: loc.id,
// //           locationName: loc.name,
// //           totalPlays: s.totalPlays,
// //           totalRevenue: Number(s.totalRevenue.toFixed(2)),
// //           totalRecharged: Number(s.totalRecharged.toFixed(2)),
// //           uniqueCustomers: s.uniqueCustomers.size,
// //         };
// //       })
// //       .sort((a, b) => b.totalRevenue - a.totalRevenue);

// //     const total = allBranches.length;
// //     const totalPages = Math.max(1, Math.ceil(total / pageSize));
// //     const branches = allBranches.slice((page - 1) * pageSize, page * pageSize);

// //     return {
// //       summary: {
// //         totalBranches: allBranches.length,
// //         totalRevenue: allBranches
// //           .reduce((sum, b) => sum + b.totalRevenue, 0)
// //           .toFixed(2),
// //         totalPlays: allBranches.reduce((sum, b) => sum + b.totalPlays, 0),
// //       },
// //       branches,
// //       pagination: { total, page, pageSize, totalPages },
// //     };
// //   }

// //   // NEW - New vs Returning Customer Report. "New" means the
// //   // customer's OWN account was created within the selected date
// //   // range (Customer.createdAt) - not their first transaction, since
// //   // a customer can be registered without immediately playing.
// //   // "Returning" means they transacted in this range but their
// //   // account predates it. This deliberately does NOT require a
// //   // transaction to count as "new" - a walk-in who registers but
// //   // hasn't recharged yet is still a genuinely new customer for
// //   // growth-tracking purposes.
// //   async getNewVsReturningReport(
// //     creator: CreatorContext,
// //     query: NewVsReturningReportQuery,
// //   ) {
// //     const locationFilter = this.resolveLocationFilter(
// //       creator,
// //       query.locationId,
// //     );
// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);
// //     const page = query.page ?? 1;
// //     const pageSize = query.pageSize ?? 25;

// //     const customerWhere: any = { tenantId: creator.tenantId };
// //     if (locationFilter) {
// //       customerWhere.locationId = Array.isArray(locationFilter)
// //         ? { [Op.in]: locationFilter }
// //         : locationFilter;
// //     }

// //     const newCustomerWhere: any = {
// //       ...customerWhere,
// //       createdAt: { [Op.between]: [startDate, endDate] },
// //     };
// //     const newCustomers = await Customer.findAll({ where: newCustomerWhere });
// //     const newCustomerIds = new Set(newCustomers.map((c) => c.id));

// //     // Returning = transacted in range AND their account predates
// //     // the range start. Found via transactions (not a customer-table
// //     // date filter), since "returning" is inherently about ACTIVITY,
// //     // not registration.
// //     const txWhere: any = { createdAt: { [Op.between]: [startDate, endDate] } };
// //     if (locationFilter) txWhere.locationId = locationFilter;
// //     const txs = await walletTransactionRepository.findAllForReport(
// //       creator.tenantId,
// //       txWhere,
// //     );

// //     const cardIds = [...new Set(txs.map((t) => t.cardId))];
// //     const cards = cardIds.length
// //       ? await Card.findAll({ where: { id: cardIds } })
// //       : [];
// //     const cardMap = new Map(cards.map((c) => [c.id, c]));

// //     const activeCustomerIds = new Set<string>();
// //     for (const t of txs) {
// //       const card = cardMap.get(t.cardId);
// //       if (card?.customerId) activeCustomerIds.add(card.customerId);
// //     }

// //     const returningCustomerIds = [...activeCustomerIds].filter(
// //       (id) => !newCustomerIds.has(id),
// //     );
// //     const returningCustomers = returningCustomerIds.length
// //       ? await Customer.findAll({ where: { id: returningCustomerIds } })
// //       : [];

// //     // Per-customer transaction totals, needed for both segments'
// //     // detail rows.
// //     const spendByCustomer = new Map<
// //       string,
// //       { recharged: number; spent: number; lastActivityAt: Date }
// //     >();
// //     for (const t of txs) {
// //       const card = cardMap.get(t.cardId);
// //       if (!card?.customerId) continue;
// //       if (!spendByCustomer.has(card.customerId)) {
// //         spendByCustomer.set(card.customerId, {
// //           recharged: 0,
// //           spent: 0,
// //           lastActivityAt: t.createdAt,
// //         });
// //       }
// //       const s = spendByCustomer.get(card.customerId)!;
// //       const amt = parseFloat(t.finalAmount || "0");
// //       if (t.type === "recharge") s.recharged += amt;
// //       else if (t.type === "deduct") s.spent += amt;
// //       if (new Date(t.createdAt) > new Date(s.lastActivityAt)) {
// //         s.lastActivityAt = t.createdAt;
// //       }
// //     }

// //     const buildRow = (c: any, segment: "new" | "returning") => {
// //       const s = spendByCustomer.get(c.id);
// //       return {
// //         customerId: c.id,
// //         customerName: c.name,
// //         customerPhone: c.phone,
// //         segment,
// //         registeredAt: c.createdAt,
// //         totalRecharged: (s?.recharged ?? 0).toFixed(2),
// //         totalSpent: (s?.spent ?? 0).toFixed(2),
// //         lastActivityAt: s?.lastActivityAt ?? null,
// //       };
// //     };

// //     let allRows = [
// //       ...newCustomers.map((c) => buildRow(c, "new")),
// //       ...returningCustomers.map((c) => buildRow(c, "returning")),
// //     ];

// //     if (query.segment) {
// //       allRows = allRows.filter((r) => r.segment === query.segment);
// //     }
// //     allRows.sort(
// //       (a, b) =>
// //         new Date(b.lastActivityAt ?? b.registeredAt).getTime() -
// //         new Date(a.lastActivityAt ?? a.registeredAt).getTime(),
// //     );

// //     const total = allRows.length;
// //     const totalPages = Math.max(1, Math.ceil(total / pageSize));
// //     const customers = allRows.slice((page - 1) * pageSize, page * pageSize);

// //     return {
// //       summary: {
// //         totalNew: newCustomers.length,
// //         totalReturning: returningCustomers.length,
// //         newCustomerRevenue: newCustomers
// //           .reduce((sum, c) => sum + (spendByCustomer.get(c.id)?.spent ?? 0), 0)
// //           .toFixed(2),
// //         returningCustomerRevenue: returningCustomers
// //           .reduce((sum, c) => sum + (spendByCustomer.get(c.id)?.spent ?? 0), 0)
// //           .toFixed(2),
// //       },
// //       customers,
// //       pagination: { total, page, pageSize, totalPages },
// //     };
// //   }
// // }

// // export default new ReportService();

// // // export default new ReportService();
// // import { Op } from "sequelize";
// // import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// // import paymentSplitRepository from "../repositories/paymentSplit.repository";
// // import cardReissueRepository from "../repositories/cardReissue.repository";
// // import customerPackageRepository from "../repositories/customerPackage.repository";
// // import { LocationRepository } from "../repositories/location.repository";
// // import Device from "../db/models/device";
// // import { istStart, istEnd, istHour, istDayOfWeek } from "../utils/date.util";
// // import { getPartyCollection } from "./partyCollection.service";

// // import { ForbiddenError } from "../utils/errors/app.error";
// // import User from "../db/models/user";
// // import Customer from "../db/models/customer";
// // import Card from "../db/models/card";
// // import CardResetLog from "../db/models/cardResetingLog";
// // import RedemptionItem from "../db/models/redemptionItem";
// // import DirectSale from "../db/models/directSale";
// // import DirectSaleItem from "../db/models/directSaleItem";
// // import Location from "../db/models/location";
// // import {
// //   PaymentReportQuery,
// //   LostCardReportQuery,
// //   CustomerActivityReportQuery,
// //   CustomerPackageReportQuery,
// //   TokenRedeemReportQuery,
// //   DirectSaleReportQuery,
// //   CardReversalReportQuery,
// //   VipCustomerReportQuery,
// //   NewVsReturningReportQuery,
// //   BranchComparisonReportQuery,
// //   StaffPerformanceReportQuery,
// // } from "../dto/report.dto";

// // const locationRepository = new LocationRepository();

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // class ReportService {
// //   private resolveLocationFilter(
// //     creator: CreatorContext,
// //     requestedLocationId?: string,
// //   ): string[] | undefined {
// //     if (creator.role === "tenant_super_admin") {
// //       return requestedLocationId ? [requestedLocationId] : undefined;
// //     }
// //     if (
// //       requestedLocationId &&
// //       !creator.locationIds.includes(requestedLocationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You don't have access to that branch's reports",
// //       );
// //     }
// //     return creator.locationIds;
// //   }

// //   async getPaymentReport(creator: CreatorContext, query: PaymentReportQuery) {
// //     const locationFilter = this.resolveLocationFilter(
// //       creator,
// //       query.locationId,
// //     );

// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);
// //     const page = query.page ?? 1;
// //     const pageSize = query.pageSize ?? 50;

// //     const where: any = {
// //       type: "recharge",
// //       createdAt: { [Op.between]: [startDate, endDate] },
// //     };
// //     if (locationFilter) where.locationId = locationFilter;
// //     if (query.paymentMode) where.paymentMode = query.paymentMode;
// //     if (query.cashierId) where.cashierId = query.cashierId;
// //     if (!query.includeReversed) where.isReversed = false;

// //     const [rows, total] = await Promise.all([
// //       walletTransactionRepository.findForReport(
// //         creator.tenantId,
// //         where,
// //         pageSize,
// //         (page - 1) * pageSize,
// //       ),
// //       walletTransactionRepository.countForReport(creator.tenantId, where),
// //     ]);

// //     const cashierIds = [
// //       ...new Set(rows.map((r) => r.cashierId).filter(Boolean)),
// //     ] as string[];
// //     const reversedByIds = [
// //       ...new Set(rows.map((r) => (r as any).reversedBy).filter(Boolean)),
// //     ] as string[];
// //     const allUserIds = [...new Set([...cashierIds, ...reversedByIds])];
// //     const users = allUserIds.length
// //       ? await User.findAll({ where: { id: allUserIds } })
// //       : [];
// //     const userMap = new Map(users.map((u) => [u.id, u.name]));

// //     const locationIds = [...new Set(rows.map((r) => r.locationId))];
// //     const locations = await Promise.all(
// //       locationIds.map((id) =>
// //         locationRepository.findByIdForTenant(creator.tenantId, id),
// //       ),
// //     );
// //     const locationMap = new Map(
// //       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
// //     );

// //     // NEW - which card / which customer each payment was for (display
// //     // only). Wallet transaction -> card -> customer, all tenant-scoped,
// //     // and a missing/unassigned card or customer just shows "—".
// //     //
// //     // A card's CURRENT customer is not always who paid: when a card is
// //     // reset or recycled, card.customerId is cleared and the card can go
// //     // to someone else. Every such reset writes a card_reset_logs row
// //     // holding the customer it had until that moment, so for a payment
// //     // made BEFORE a later reset, the owner at payment time is that log's
// //     // previousCustomerId (the first reset after the payment); only a
// //     // payment made after the card's last reset belongs to the current
// //     // customer. Read-only - no schema change.
// //     const cardIds = [
// //       ...new Set(rows.map((r) => r.cardId).filter(Boolean)),
// //     ] as string[];
// //     const cards = cardIds.length
// //       ? await Card.findAll({
// //           where: { id: cardIds, tenantId: creator.tenantId },
// //         })
// //       : [];
// //     const cardMap = new Map(cards.map((c) => [c.id, c]));
// //     const resetLogs = cardIds.length
// //       ? await CardResetLog.findAll({
// //           where: { cardId: cardIds, tenantId: creator.tenantId },
// //           order: [["createdAt", "ASC"]],
// //         })
// //       : [];
// //     const resetsByCard = new Map<string, CardResetLog[]>();
// //     for (const log of resetLogs) {
// //       const list = resetsByCard.get(log.cardId) ?? [];
// //       list.push(log);
// //       resetsByCard.set(log.cardId, list);
// //     }
// //     const ownerAt = (cardId: string, paidAt: Date): string | null => {
// //       const nextReset = (resetsByCard.get(cardId) ?? []).find(
// //         (l) => new Date(l.createdAt).getTime() > new Date(paidAt).getTime(),
// //       );
// //       if (nextReset) return nextReset.previousCustomerId;
// //       return cardMap.get(cardId)?.customerId ?? null;
// //     };
// //     const customerIds = [
// //       ...new Set(
// //         [
// //           ...cards.map((c) => c.customerId),
// //           ...resetLogs.map((l) => l.previousCustomerId),
// //         ].filter(Boolean),
// //       ),
// //     ] as string[];
// //     const customers = customerIds.length
// //       ? await Customer.findAll({
// //           where: { id: customerIds, tenantId: creator.tenantId },
// //         })
// //       : [];
// //     const customerNameMap = new Map(customers.map((c) => [c.id, c.name]));

// //     const detailedRows = await Promise.all(
// //       rows.map(async (r) => {
// //         const splits =
// //           r.paymentMode === "MIXED"
// //             ? await paymentSplitRepository.findByTransaction(
// //                 creator.tenantId,
// //                 r.id,
// //               )
// //             : [];
// //         const card = r.cardId ? cardMap.get(r.cardId) : undefined;
// //         const ownerId = r.cardId ? ownerAt(r.cardId, r.createdAt) : null;
// //         return {
// //           id: r.id,
// //           createdAt: r.createdAt,
// //           finalAmount: r.finalAmount,
// //           amountMain: r.amountMain,
// //           amountBonus: r.amountBonus,
// //           paymentMode: r.paymentMode,
// //           isReversed: (r as any).isReversed,
// //           locationName: locationMap.get(r.locationId) ?? "—",
// //           customerName: ownerId ? (customerNameMap.get(ownerId) ?? "—") : "—",
// //           cardRfid: card?.rfidUid ?? "—",
// //           cashierName: r.cashierId
// //             ? (userMap.get(r.cashierId) ?? "Unknown")
// //             : "System",
// //           splits: splits.map((s) => ({
// //             paymentMode: s.paymentMode,
// //             amount: s.amount,
// //           })),
// //           reversal: (r as any).isReversed
// //             ? {
// //                 reason: (r as any).reversalReason,
// //                 remarks: (r as any).reversalRemarks,
// //                 reversedAt: (r as any).reversedAt,
// //                 reversedByName: (r as any).reversedBy
// //                   ? (userMap.get((r as any).reversedBy) ?? "Unknown")
// //                   : null,
// //               }
// //             : null,
// //         };
// //       }),
// //     );

// //     const allMatching = await walletTransactionRepository.findAllForReport(
// //       creator.tenantId,
// //       where,
// //     );
// //     const byTender: Record<string, number> = { CASH: 0, CARD: 0, UPI: 0 };

// //     for (const t of allMatching) {
// //       if (t.paymentMode === "MIXED") {
// //         const splits = await paymentSplitRepository.findByTransaction(
// //           creator.tenantId,
// //           t.id,
// //         );
// //         for (const s of splits) {
// //           byTender[s.paymentMode] =
// //             (byTender[s.paymentMode] ?? 0) + parseFloat(s.amount);
// //         }
// //       } else if (t.paymentMode) {
// //         byTender[t.paymentMode] =
// //           (byTender[t.paymentMode] ?? 0) + parseFloat(t.finalAmount);
// //       }
// //     }

// //     const totalCollected = Object.values(byTender).reduce((a, b) => a + b, 0);
// //     const transactionCount = allMatching.length;

// //     const reversedCount = await walletTransactionRepository.countForReport(
// //       creator.tenantId,
// //       {
// //         ...where,
// //         isReversed: true,
// //       },
// //     );

// //     // NEW - party payments (booking_payments) were never part of this
// //     // report, so a day with a Rs.32,100 party showed only the card money.
// //     // They are returned SEPARATELY (not mixed into the paginated card
// //     // rows above, and not added into totalCollected, so every existing
// //     // number keeps its meaning) and the screen shows them as their own
// //     // block with a combined grand total.
// //     // Same filters as the report: branch, cashier (= who took the
// //     // payment) and payment mode. A "MIXED" filter can never match a party
// //     // payment (they are always one mode), so it yields none.
// //     const partyTenderFilter =
// //       query.paymentMode === "CASH" ||
// //       query.paymentMode === "CARD" ||
// //       query.paymentMode === "UPI"
// //         ? (query.paymentMode.toLowerCase() as "cash" | "card" | "upi")
// //         : undefined;
// //     const party =
// //       query.paymentMode && !partyTenderFilter
// //         ? null
// //         : await getPartyCollection({
// //             tenantId: creator.tenantId,
// //             locationIds: locationFilter,
// //             from: startDate,
// //             to: endDate,
// //             recordedBy: query.cashierId,
// //             tender: partyTenderFilter,
// //             withRows: true,
// //           });
// //     const partyTotal = party?.total ?? 0;

// //     return {
// //       party: {
// //         total: partyTotal.toFixed(2),
// //         count: party?.count ?? 0,
// //         byTender: {
// //           CASH: (party?.byTender.cash ?? 0).toFixed(2),
// //           CARD: (party?.byTender.card ?? 0).toFixed(2),
// //           UPI: (party?.byTender.upi ?? 0).toFixed(2),
// //         },
// //         reversedTotal: (party?.reversedTotal ?? 0).toFixed(2),
// //         reversedCount: party?.reversedCount ?? 0,
// //         // every payment in the range, newest last; voided ones flagged
// //         payments: party?.rows ?? [],
// //         // card money + party money, per mode and overall
// //         grandTotal: (totalCollected + partyTotal).toFixed(2),
// //         grandByTender: {
// //           CASH: (byTender.CASH + (party?.byTender.cash ?? 0)).toFixed(2),
// //           CARD: (byTender.CARD + (party?.byTender.card ?? 0)).toFixed(2),
// //           UPI: (byTender.UPI + (party?.byTender.upi ?? 0)).toFixed(2),
// //         },
// //       },
// //       summary: {
// //         totalCollected: totalCollected.toFixed(2),
// //         transactionCount,
// //         averageTransaction:
// //           transactionCount > 0
// //             ? (totalCollected / transactionCount).toFixed(2)
// //             : "0.00",
// //         byTender: {
// //           CASH: byTender.CASH.toFixed(2),
// //           CARD: byTender.CARD.toFixed(2),
// //           UPI: byTender.UPI.toFixed(2),
// //         },
// //         reversedCount,
// //       },
// //       transactions: detailedRows,
// //       pagination: { page, pageSize, total },
// //     };
// //   }

// //   async getLostCardReport(creator: CreatorContext, query: LostCardReportQuery) {
// //     const locationFilter = this.resolveLocationFilter(
// //       creator,
// //       query.locationId,
// //     );

// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);
// //     const page = query.page ?? 1;
// //     const pageSize = query.pageSize ?? 50;

// //     const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
// //     if (locationFilter) where.locationId = locationFilter;
// //     if (query.reason) where.reason = query.reason;

// //     const [rows, total] = await Promise.all([
// //       cardReissueRepository.findForReport(
// //         creator.tenantId,
// //         where,
// //         pageSize,
// //         (page - 1) * pageSize,
// //       ),
// //       cardReissueRepository.countForReport(creator.tenantId, where),
// //     ]);

// //     const staffIds = [...new Set(rows.map((r) => r.reissuedBy))];
// //     const customerIds = [...new Set(rows.map((r) => r.customerId))];
// //     const [staff, customers] = await Promise.all([
// //       staffIds.length
// //         ? User.findAll({ where: { id: staffIds } })
// //         : Promise.resolve([]),
// //       customerIds.length
// //         ? Customer.findAll({ where: { id: customerIds } })
// //         : Promise.resolve([]),
// //     ]);
// //     const staffMap = new Map(staff.map((u) => [u.id, u.name]));
// //     const customerMap = new Map(
// //       customers.map((c) => [c.id, { name: c.name, phone: c.phone }]),
// //     );

// //     const locationIds = [...new Set(rows.map((r) => r.locationId))];
// //     const locations = await Promise.all(
// //       locationIds.map((id) =>
// //         locationRepository.findByIdForTenant(creator.tenantId, id),
// //       ),
// //     );
// //     const locationMap = new Map(
// //       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
// //     );

// //     const feeTransactionIds = rows
// //       .map((r) => r.feeTransactionId)
// //       .filter(Boolean) as string[];
// //     const feeTransactions = feeTransactionIds.length
// //       ? await Promise.all(
// //           feeTransactionIds.map((id) =>
// //             walletTransactionRepository.findByIdForTenant(creator.tenantId, id),
// //           ),
// //         )
// //       : [];
// //     const feeTxMap = new Map(
// //       feeTransactions.filter(Boolean).map((t) => [t!.id, t!]),
// //     );

// //     const detailedRows = await Promise.all(
// //       rows.map(async (r) => {
// //         const feeTx = r.feeTransactionId
// //           ? feeTxMap.get(r.feeTransactionId)
// //           : null;
// //         const splits =
// //           feeTx?.paymentMode === "MIXED"
// //             ? await paymentSplitRepository.findByTransaction(
// //                 creator.tenantId,
// //                 feeTx.id,
// //               )
// //             : [];
// //         return {
// //           id: r.id,
// //           createdAt: r.createdAt,
// //           oldCardRfid: (r as any).oldCard?.rfidUid ?? "—",
// //           newCardRfid: (r as any).newCard?.rfidUid ?? "—",
// //           customerName: customerMap.get(r.customerId)?.name ?? "Unknown",
// //           customerPhone: customerMap.get(r.customerId)?.phone ?? "—",
// //           locationName: locationMap.get(r.locationId) ?? "—",
// //           reissuedByName: staffMap.get(r.reissuedBy) ?? "Unknown",
// //           reason: r.reason,
// //           remarks: r.remarks,
// //           feeAmount: feeTx?.finalAmount ?? "0.00",
// //           feePaymentMode: feeTx?.paymentMode ?? null,
// //           feeSplits: splits.map((s) => ({
// //             paymentMode: s.paymentMode,
// //             amount: s.amount,
// //           })),
// //           mainBalanceCarried: r.mainBalanceCarried,
// //           bonusBalanceCarried: r.bonusBalanceCarried,
// //           ticketBalanceCarried: r.ticketBalanceCarried,
// //         };
// //       }),
// //     );

// //     const allMatching = await cardReissueRepository.findAllForReport(
// //       creator.tenantId,
// //       where,
// //     );
// //     let totalFees = 0;
// //     let totalBalanceProtected = 0;
// //     const byReason: Record<string, number> = {
// //       lost: 0,
// //       damaged: 0,
// //       stolen: 0,
// //       other: 0,
// //     };

// //     for (const r of allMatching) {
// //       byReason[r.reason] = (byReason[r.reason] ?? 0) + 1;
// //       totalBalanceProtected +=
// //         parseFloat(r.mainBalanceCarried) + parseFloat(r.bonusBalanceCarried);
// //       if (r.feeTransactionId) {
// //         const tx = await walletTransactionRepository.findByIdForTenant(
// //           creator.tenantId,
// //           r.feeTransactionId,
// //         );
// //         if (tx) totalFees += parseFloat(tx.finalAmount);
// //       }
// //     }

// //     const totalReissues = allMatching.length;

// //     return {
// //       summary: {
// //         totalReissues,
// //         totalFeesCollected: totalFees.toFixed(2),
// //         averageFee:
// //           totalReissues > 0 ? (totalFees / totalReissues).toFixed(2) : "0.00",
// //         totalBalanceProtected: totalBalanceProtected.toFixed(2),
// //         byReason,
// //       },
// //       reissues: detailedRows,
// //       pagination: { page, pageSize, total },
// //     };
// //   }

// //   // NEW - Customer Activity / Balance Report. Grouped BY CUSTOMER (not
// //   // by transaction), across ALL their transactions in the range,
// //   // regardless of which card was used - a reissue mid-day shouldn't
// //   // split a customer's day into two invisible halves. Pagination
// //   // happens AFTER grouping, since the unit here is "a customer," not
// //   // "a row."
// //   // async getCustomerActivityReport(
// //   //   creator: CreatorContext,
// //   //   query: CustomerActivityReportQuery,
// //   // ) {
// //   //   const locationFilter = this.resolveLocationFilter(
// //   //     creator,
// //   //     query.locationId,
// //   //   );
// //   //   const startDate = new Date(`${query.startDate}T00:00:00`);
// //   //   const endDate = new Date(`${query.endDate}T23:59:59`);
// //   //   const page = query.page ?? 1;
// //   //   const pageSize = query.pageSize ?? 25;

// //   //   const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
// //   //   if (locationFilter) where.locationId = locationFilter;

// //   //   const emptyResult = {
// //   //     summary: {
// //   //       totalCustomers: 0,
// //   //       totalRecharged: "0.00",
// //   //       totalSpent: "0.00",
// //   //       totalReversed: "0.00",
// //   //       totalReissueFees: "0.00",
// //   //     },
// //   //     customers: [] as any[],
// //   //     pagination: { page, pageSize, total: 0 },
// //   //   };

// //   //   const allTxs = await walletTransactionRepository.findAllForReport(
// //   //     creator.tenantId,
// //   //     where,
// //   //   );
// //   //   if (allTxs.length === 0) return emptyResult;

// //   //   const cardIds = [...new Set(allTxs.map((t) => t.cardId))];
// //   //   const cards = await Card.findAll({ where: { id: cardIds } });
// //   //   const cardMap = new Map(cards.map((c) => [c.id, c]));

// //   //   const customerIds = [
// //   //     ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
// //   //   ] as string[];
// //   //   let matchedCustomers = customerIds.length
// //   //     ? await Customer.findAll({ where: { id: customerIds } })
// //   //     : [];
// //   //   if (query.search) {
// //   //     const term = query.search.toLowerCase();
// //   //     matchedCustomers = matchedCustomers.filter(
// //   //       (c) =>
// //   //         (c.name ?? "").toLowerCase().includes(term) ||
// //   //         (c.phone ?? "").includes(term),
// //   //     );
// //   //   }
// //   //   const allowedCustomerIds = new Set(matchedCustomers.map((c) => c.id));
// //   //   const customerMap = new Map(matchedCustomers.map((c) => [c.id, c]));
// //   //   if (allowedCustomerIds.size === 0) return emptyResult;

// //   //   const staffIds = [
// //   //     ...new Set(allTxs.map((t) => t.cashierId).filter(Boolean)),
// //   //   ] as string[];
// //   //   const reversedByIds = [
// //   //     ...new Set(allTxs.map((t) => (t as any).reversedBy).filter(Boolean)),
// //   //   ] as string[];
// //   //   const allUserIds = [...new Set([...staffIds, ...reversedByIds])];
// //   //   const users = allUserIds.length
// //   //     ? await User.findAll({ where: { id: allUserIds } })
// //   //     : [];
// //   //   const userMap = new Map(users.map((u) => [u.id, u.name]));

// //   //   const groups = new Map<string, any>();
// //   //   for (const t of allTxs) {
// //   //     const card = cardMap.get(t.cardId);
// //   //     if (!card || !card.customerId || !allowedCustomerIds.has(card.customerId))
// //   //       continue;

// //   //     if (!groups.has(card.customerId)) {
// //   //       groups.set(card.customerId, {
// //   //         customerId: card.customerId,
// //   //         totalRecharged: 0,
// //   //         totalSpent: 0,
// //   //         totalReversed: 0,
// //   //         totalReissueFees: 0,
// //   //         ticketsWon: 0,
// //   //         ticketsDeposited: 0,
// //   //         transactionCount: 0,
// //   //         lastActivityAt: t.createdAt,
// //   //         cardsTouched: new Set<string>(),
// //   //         rawTxs: [] as any[],
// //   //       });
// //   //     }
// //   //     const g = groups.get(card.customerId);
// //   //     g.transactionCount += 1;
// //   //     g.cardsTouched.add(card.id);
// //   //     if (new Date(t.createdAt) > new Date(g.lastActivityAt))
// //   //       g.lastActivityAt = t.createdAt;

// //   //     const finalAmount = parseFloat(t.finalAmount || "0");
// //   //     if (t.type === "recharge") g.totalRecharged += finalAmount;
// //   //     else if (t.type === "deduct") g.totalSpent += finalAmount;
// //   //     else if (t.type === "reversal") g.totalReversed += finalAmount;
// //   //     else if (t.type === "reissue_fee") g.totalReissueFees += finalAmount;
// //   //     else if (t.type === "ticket_credit") g.ticketsWon += t.amountTickets || 0;
// //   //     else if (t.type === "ticket_deposit")
// //   //       g.ticketsDeposited += t.amountTickets || 0;

// //   //     g.rawTxs.push(t);
// //   //   }

// //   //   let summaryRecharged = 0,
// //   //     summarySpent = 0,
// //   //     summaryReversed = 0,
// //   //     summaryReissueFees = 0;
// //   //   for (const g of groups.values()) {
// //   //     summaryRecharged += g.totalRecharged;
// //   //     summarySpent += g.totalSpent;
// //   //     summaryReversed += g.totalReversed;
// //   //     summaryReissueFees += g.totalReissueFees;
// //   //   }

// //   //   const allGroups = [...groups.values()].sort(
// //   //     (a, b) =>
// //   //       new Date(b.lastActivityAt).getTime() -
// //   //       new Date(a.lastActivityAt).getTime(),
// //   //   );
// //   //   const total = allGroups.length;
// //   //   const pageGroups = allGroups.slice((page - 1) * pageSize, page * pageSize);

// //   //   // Splits/reversal detail only enriched for the CURRENT PAGE's
// //   //   // transactions - doing this for every customer in the whole date
// //   //   // range upfront would be wasteful for a busy day.
// //   //   const customers = await Promise.all(
// //   //     pageGroups.map(async (g) => {
// //   //       const customer = customerMap.get(g.customerId);
// //   //       const cardsTouched = [...g.cardsTouched]
// //   //         .map((id) => cardMap.get(id))
// //   //         .filter(Boolean) as any[];
// //   //       const activeCard =
// //   //         cardsTouched.find((c) => c.status === "active") ??
// //   //         cardsTouched[cardsTouched.length - 1];

// //   //       const sortedRaw = [...g.rawTxs].sort(
// //   //         (a: any, b: any) =>
// //   //           new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
// //   //       );

// //   //       const transactions = await Promise.all(
// //   //         sortedRaw.map(async (t: any) => {
// //   //           const card = cardMap.get(t.cardId);
// //   //           const splits =
// //   //             t.paymentMode === "MIXED"
// //   //               ? await paymentSplitRepository.findByTransaction(
// //   //                   creator.tenantId,
// //   //                   t.id,
// //   //                 )
// //   //               : [];
// //   //           return {
// //   //             id: t.id,
// //   //             createdAt: t.createdAt,
// //   //             type: t.type,
// //   //             cardRfid: card?.rfidUid ?? "—",
// //   //             finalAmount: t.finalAmount,
// //   //             amountMain: t.amountMain,
// //   //             amountBonus: t.amountBonus,
// //   //             amountTickets: t.amountTickets,
// //   //             paymentMode: t.paymentMode,
// //   //             splits: splits.map((s) => ({
// //   //               paymentMode: s.paymentMode,
// //   //               amount: s.amount,
// //   //             })),
// //   //             isReversed: t.isReversed,
// //   //             cashierName: t.cashierId
// //   //               ? (userMap.get(t.cashierId) ?? "Unknown")
// //   //               : "System",
// //   //             reversal: t.isReversed
// //   //               ? {
// //   //                   reason: t.reversalReason,
// //   //                   remarks: t.reversalRemarks,
// //   //                   reversedAt: t.reversedAt,
// //   //                   reversedByName: t.reversedBy
// //   //                     ? (userMap.get(t.reversedBy) ?? "Unknown")
// //   //                     : null,
// //   //                 }
// //   //               : null,
// //   //           };
// //   //         }),
// //   //       );

// //   //       return {
// //   //         customerId: g.customerId,
// //   //         customerName: customer?.name ?? "Unknown",
// //   //         customerPhone: customer?.phone ?? "—",
// //   //         cardRfid: activeCard?.rfidUid ?? "—",
// //   //         cardStatus: activeCard?.status ?? "unassigned",
// //   //         currentMainBalance: activeCard?.mainBalance ?? "0.00",
// //   //         currentBonusBalance: activeCard?.bonusBalance ?? "0.00",
// //   //         currentTicketBalance: activeCard?.ticketBalance ?? 0,
// //   //         totalRecharged: g.totalRecharged.toFixed(2),
// //   //         totalSpent: g.totalSpent.toFixed(2),
// //   //         totalReversed: g.totalReversed.toFixed(2),
// //   //         totalReissueFees: g.totalReissueFees.toFixed(2),
// //   //         ticketsWon: g.ticketsWon,
// //   //         ticketsDeposited: g.ticketsDeposited,
// //   //         transactionCount: g.transactionCount,
// //   //         lastActivityAt: g.lastActivityAt,
// //   //         multipleCardsUsed: cardsTouched.length > 1,
// //   //         transactions,
// //   //       };
// //   //     }),
// //   //   );

// //   //   return {
// //   //     summary: {
// //   //       totalCustomers: total,
// //   //       totalRecharged: summaryRecharged.toFixed(2),
// //   //       totalSpent: summarySpent.toFixed(2),
// //   //       totalReversed: summaryReversed.toFixed(2),
// //   //       totalReissueFees: summaryReissueFees.toFixed(2),
// //   //     },
// //   //     customers,
// //   //     pagination: { page, pageSize, total },
// //   //   };
// //   // }
// //   async getCustomerActivityReport(
// //     creator: CreatorContext,
// //     query: CustomerActivityReportQuery,
// //   ) {
// //     const locationFilter = this.resolveLocationFilter(
// //       creator,
// //       query.locationId,
// //     );
// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);
// //     const page = query.page ?? 1;
// //     const pageSize = query.pageSize ?? 25;

// //     const emptyResult = {
// //       summary: {
// //         totalCustomers: 0,
// //         totalRecharged: "0.00",
// //         totalSpent: "0.00",
// //         totalReversed: "0.00",
// //         totalReissueFees: "0.00",
// //       },
// //       customers: [] as any[],
// //       pagination: { page, pageSize, total: 0 },
// //     };

// //     // Tap-to-filter. A tapped RFID resolves to exactly one customer,
// //     // bypassing the fuzzy name/phone search entirely - a wrong card
// //     // scanned or a card with no customer both surface as an explicit
// //     // tapError, rather than silently falling back to "show everyone,"
// //     // which would be a confusing failure mode right at a cashier
// //     // counter.
// //     let tapFilterCustomerId: string | undefined;
// //     if (query.rfidUid) {
// //       const tappedCard = await Card.findOne({
// //         where: { tenantId: creator.tenantId, rfidUid: query.rfidUid },
// //       });
// //       if (!tappedCard || !tappedCard.customerId) {
// //         return {
// //           ...emptyResult,
// //           tapError: !tappedCard
// //             ? "No card registered with this RFID"
// //             : "This card isn't linked to a customer yet",
// //         };
// //       }
// //       tapFilterCustomerId = tappedCard.customerId;
// //     }

// //     const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
// //     if (locationFilter) where.locationId = locationFilter;

// //     const allTxs = await walletTransactionRepository.findAllForReport(
// //       creator.tenantId,
// //       where,
// //     );
// //     if (allTxs.length === 0) return emptyResult;

// //     const cardIds = [...new Set(allTxs.map((t) => t.cardId))];
// //     const cards = await Card.findAll({ where: { id: cardIds } });
// //     const cardMap = new Map(cards.map((c) => [c.id, c]));

// //     // NEW - device batch-lookup, same pattern getTransactionHistory()
// //     // already uses in card.service.ts. Without this, every play row
// //     // shows a generic "Play / Deduction" label with no way to tell
// //     // which physical machine it happened on.
// //     const deviceIds = [
// //       ...new Set(allTxs.map((t: any) => t.deviceId).filter(Boolean)),
// //     ] as string[];
// //     const devices = deviceIds.length
// //       ? await Device.findAll({
// //           where: { id: deviceIds },
// //           attributes: ["id", "name", "machineNo"],
// //         })
// //       : [];
// //     const deviceMap = new Map(devices.map((d) => [d.id, d]));

// //     const customerIds = [
// //       ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
// //     ] as string[];
// //     let matchedCustomers = customerIds.length
// //       ? await Customer.findAll({ where: { id: customerIds } })
// //       : [];

// //     // Tap-filter takes priority over the text search box. If both are
// //     // somehow present in one request, the tap wins - it's the more
// //     // precise, deliberate action.
// //     if (tapFilterCustomerId) {
// //       matchedCustomers = matchedCustomers.filter(
// //         (c) => c.id === tapFilterCustomerId,
// //       );
// //     } else if (query.search) {
// //       const term = query.search.toLowerCase();
// //       matchedCustomers = matchedCustomers.filter(
// //         (c) =>
// //           (c.name ?? "").toLowerCase().includes(term) ||
// //           (c.phone ?? "").includes(term),
// //       );
// //     }
// //     const allowedCustomerIds = new Set(matchedCustomers.map((c) => c.id));
// //     const customerMap = new Map(matchedCustomers.map((c) => [c.id, c]));
// //     if (allowedCustomerIds.size === 0) {
// //       // A tap that resolved to a real customer with no transactions in
// //       // this date range deserves a different message than a generic
// //       // "no results" - the customer exists, they just didn't transact
// //       // within the selected range.
// //       if (tapFilterCustomerId) {
// //         return {
// //           ...emptyResult,
// //           tapError: "No activity for this customer in the selected date range",
// //         };
// //       }
// //       return emptyResult;
// //     }

// //     const staffIds = [
// //       ...new Set(allTxs.map((t) => t.cashierId).filter(Boolean)),
// //     ] as string[];
// //     const reversedByIds = [
// //       ...new Set(allTxs.map((t) => (t as any).reversedBy).filter(Boolean)),
// //     ] as string[];
// //     const allUserIds = [...new Set([...staffIds, ...reversedByIds])];
// //     const users = allUserIds.length
// //       ? await User.findAll({ where: { id: allUserIds } })
// //       : [];
// //     const userMap = new Map(users.map((u) => [u.id, u.name]));

// //     const groups = new Map<string, any>();
// //     for (const t of allTxs) {
// //       const card = cardMap.get(t.cardId);
// //       if (!card || !card.customerId || !allowedCustomerIds.has(card.customerId))
// //         continue;

// //       if (!groups.has(card.customerId)) {
// //         groups.set(card.customerId, {
// //           customerId: card.customerId,
// //           totalRecharged: 0,
// //           totalSpent: 0,
// //           totalReversed: 0,
// //           totalReissueFees: 0,
// //           ticketsWon: 0,
// //           ticketsDeposited: 0,
// //           transactionCount: 0,
// //           lastActivityAt: t.createdAt,
// //           cardsTouched: new Set<string>(),
// //           rawTxs: [] as any[],
// //         });
// //       }
// //       const g = groups.get(card.customerId);
// //       g.transactionCount += 1;
// //       g.cardsTouched.add(card.id);
// //       if (new Date(t.createdAt) > new Date(g.lastActivityAt))
// //         g.lastActivityAt = t.createdAt;

// //       const finalAmount = parseFloat(t.finalAmount || "0");
// //       if (t.type === "recharge") g.totalRecharged += finalAmount;
// //       else if (t.type === "deduct") g.totalSpent += finalAmount;
// //       else if (t.type === "reversal") g.totalReversed += finalAmount;
// //       else if (t.type === "reissue_fee") g.totalReissueFees += finalAmount;
// //       else if (t.type === "ticket_credit") g.ticketsWon += t.amountTickets || 0;
// //       else if (t.type === "ticket_deposit")
// //         g.ticketsDeposited += t.amountTickets || 0;

// //       g.rawTxs.push(t);
// //     }

// //     let summaryRecharged = 0,
// //       summarySpent = 0,
// //       summaryReversed = 0,
// //       summaryReissueFees = 0;
// //     for (const g of groups.values()) {
// //       summaryRecharged += g.totalRecharged;
// //       summarySpent += g.totalSpent;
// //       summaryReversed += g.totalReversed;
// //       summaryReissueFees += g.totalReissueFees;
// //     }

// //     const allGroups = [...groups.values()].sort(
// //       (a, b) =>
// //         new Date(b.lastActivityAt).getTime() -
// //         new Date(a.lastActivityAt).getTime(),
// //     );
// //     const total = allGroups.length;
// //     const pageGroups = allGroups.slice((page - 1) * pageSize, page * pageSize);

// //     // Splits/reversal detail only enriched for the CURRENT PAGE's
// //     // transactions - doing this for every customer in the whole date
// //     // range upfront would be wasteful for a busy day.
// //     const customers = await Promise.all(
// //       pageGroups.map(async (g) => {
// //         const customer = customerMap.get(g.customerId);
// //         const cardsTouched = [...g.cardsTouched]
// //           .map((id) => cardMap.get(id))
// //           .filter(Boolean) as any[];
// //         const activeCard =
// //           cardsTouched.find((c) => c.status === "active") ??
// //           cardsTouched[cardsTouched.length - 1];

// //         const sortedRaw = [...g.rawTxs].sort(
// //           (a: any, b: any) =>
// //             new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
// //         );

// //         const transactions = await Promise.all(
// //           sortedRaw.map(async (t: any) => {
// //             const card = cardMap.get(t.cardId);
// //             const splits =
// //               t.paymentMode === "MIXED"
// //                 ? await paymentSplitRepository.findByTransaction(
// //                     creator.tenantId,
// //                     t.id,
// //                   )
// //                 : [];
// //             return {
// //               id: t.id,
// //               createdAt: t.createdAt,
// //               type: t.type,
// //               cardRfid: card?.rfidUid ?? "—",
// //               finalAmount: t.finalAmount,
// //               amountMain: t.amountMain,
// //               amountBonus: t.amountBonus,
// //               amountTickets: t.amountTickets,
// //               paymentMode: t.paymentMode,
// //               // NEW - which physical machine this play happened on,
// //               // so the frontend can show the actual game name instead
// //               // of a generic "Play / Deduction" label.
// //               deviceName: t.deviceId
// //                 ? (deviceMap.get(t.deviceId)?.name ?? "Unknown device")
// //                 : null,
// //               machineNo: t.deviceId
// //                 ? (deviceMap.get(t.deviceId)?.machineNo ?? null)
// //                 : null,
// //               splits: splits.map((s) => ({
// //                 paymentMode: s.paymentMode,
// //                 amount: s.amount,
// //               })),
// //               isReversed: t.isReversed,
// //               cashierName: t.cashierId
// //                 ? (userMap.get(t.cashierId) ?? "Unknown")
// //                 : "System",
// //               reversal: t.isReversed
// //                 ? {
// //                     reason: t.reversalReason,
// //                     remarks: t.reversalRemarks,
// //                     reversedAt: t.reversedAt,
// //                     reversedByName: t.reversedBy
// //                       ? (userMap.get(t.reversedBy) ?? "Unknown")
// //                       : null,
// //                   }
// //                 : null,
// //             };
// //           }),
// //         );

// //         return {
// //           customerId: g.customerId,
// //           customerName: customer?.name ?? "Unknown",
// //           customerPhone: customer?.phone ?? "—",
// //           cardRfid: activeCard?.rfidUid ?? "—",
// //           cardStatus: activeCard?.status ?? "unassigned",
// //           currentMainBalance: activeCard?.mainBalance ?? "0.00",
// //           currentBonusBalance: activeCard?.bonusBalance ?? "0.00",
// //           currentTicketBalance: activeCard?.ticketBalance ?? 0,
// //           totalRecharged: g.totalRecharged.toFixed(2),
// //           totalSpent: g.totalSpent.toFixed(2),
// //           totalReversed: g.totalReversed.toFixed(2),
// //           totalReissueFees: g.totalReissueFees.toFixed(2),
// //           ticketsWon: g.ticketsWon,
// //           ticketsDeposited: g.ticketsDeposited,
// //           transactionCount: g.transactionCount,
// //           lastActivityAt: g.lastActivityAt,
// //           multipleCardsUsed: cardsTouched.length > 1,
// //           transactions,
// //         };
// //       }),
// //     );

// //     return {
// //       summary: {
// //         totalCustomers: total,
// //         totalRecharged: summaryRecharged.toFixed(2),
// //         totalSpent: summarySpent.toFixed(2),
// //         totalReversed: summaryReversed.toFixed(2),
// //         totalReissueFees: summaryReissueFees.toFixed(2),
// //       },
// //       customers,
// //       pagination: { page, pageSize, total },
// //     };
// //   }
// //   // NEW - Customer Package Report. Full matching set fetched, then
// //   // filtered/paginated in JS (same tradeoff already accepted elsewhere
// //   // in this service) - simpler and correct when a package-type filter
// //   // is applied, since that field lives on the associated Package row,
// //   // not on customer_packages itself.
// //   async getCustomerPackageReport(
// //     creator: CreatorContext,
// //     query: CustomerPackageReportQuery,
// //   ) {
// //     const locationFilter = this.resolveLocationFilter(
// //       creator,
// //       query.locationId,
// //     );
// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);
// //     const page = query.page ?? 1;
// //     const pageSize = query.pageSize ?? 25;

// //     const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
// //     if (locationFilter) where.locationId = locationFilter;

// //     const allRecords = await customerPackageRepository.findAllForReport(
// //       creator.tenantId,
// //       where,
// //     );
// //     const filtered = query.packageType
// //       ? allRecords.filter((r: any) => r.Package?.type === query.packageType)
// //       : allRecords;

// //     const total = filtered.length;
// //     if (total === 0) {
// //       return {
// //         summary: {
// //           totalAssigned: 0,
// //           totalRevenue: "0.00",
// //           totalBonusCredited: "0.00",
// //           byType: {},
// //         },
// //         assignments: [],
// //         pagination: { page, pageSize, total: 0 },
// //       };
// //     }

// //     const sorted = [...filtered].sort(
// //       (a: any, b: any) =>
// //         new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
// //     );
// //     const pageRecords = sorted.slice((page - 1) * pageSize, page * pageSize);

// //     const customerIds = [...new Set(pageRecords.map((r: any) => r.customerId))];
// //     const cardIds = [
// //       ...new Set(pageRecords.map((r: any) => r.cardId).filter(Boolean)),
// //     ];
// //     const staffIds = [
// //       ...new Set(pageRecords.map((r: any) => r.assignedBy).filter(Boolean)),
// //     ];
// //     const locationIds = [...new Set(pageRecords.map((r: any) => r.locationId))];

// //     const [customers, cards, staff, locations] = await Promise.all([
// //       customerIds.length
// //         ? Customer.findAll({ where: { id: customerIds } })
// //         : Promise.resolve([]),
// //       cardIds.length
// //         ? Card.findAll({ where: { id: cardIds } })
// //         : Promise.resolve([]),
// //       staffIds.length
// //         ? User.findAll({ where: { id: staffIds } })
// //         : Promise.resolve([]),
// //       Promise.all(
// //         locationIds.map((id: string) =>
// //           locationRepository.findByIdForTenant(creator.tenantId, id),
// //         ),
// //       ),
// //     ]);
// //     const customerMap = new Map(customers.map((c) => [c.id, c]));
// //     const cardMap = new Map(cards.map((c) => [c.id, c]));
// //     const staffMap = new Map(staff.map((u) => [u.id, u.name]));
// //     const locationMap = new Map(
// //       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
// //     );

// //     const assignments = pageRecords.map((r: any) => ({
// //       id: r.id,
// //       createdAt: r.createdAt,
// //       packageName: r.Package?.name ?? "Unknown",
// //       packageType: r.Package?.type ?? "other",
// //       customerName: customerMap.get(r.customerId)?.name ?? "Unknown",
// //       customerPhone: customerMap.get(r.customerId)?.phone ?? "—",
// //       cardRfid: r.cardId ? (cardMap.get(r.cardId)?.rfidUid ?? "—") : "—",
// //       locationName: locationMap.get(r.locationId) ?? "—",
// //       assignedByName: r.assignedBy
// //         ? (staffMap.get(r.assignedBy) ?? "Unknown")
// //         : "System",
// //       amountPaid: r.amountPaid,
// //       bonusCredited: r.bonusCredited,
// //       guestCount: r.guestCount,
// //       durationHours: r.durationHours,
// //       expiresAt: r.expiresAt,
// //       status: r.status,
// //     }));

// //     let totalRevenue = 0,
// //       totalBonus = 0;
// //     const byType: Record<string, { count: number; revenue: number }> = {};
// //     for (const r of filtered as any[]) {
// //       totalRevenue += parseFloat(r.amountPaid || "0");
// //       totalBonus += parseFloat(r.bonusCredited || "0");
// //       const type = r.Package?.type ?? "other";
// //       if (!byType[type]) byType[type] = { count: 0, revenue: 0 };
// //       byType[type].count += 1;
// //       byType[type].revenue += parseFloat(r.amountPaid || "0");
// //     }
// //     const byTypeFormatted = Object.fromEntries(
// //       Object.entries(byType).map(([k, v]) => [
// //         k,
// //         { count: v.count, revenue: v.revenue.toFixed(2) },
// //       ]),
// //     );

// //     return {
// //       summary: {
// //         totalAssigned: total,
// //         totalRevenue: totalRevenue.toFixed(2),
// //         totalBonusCredited: totalBonus.toFixed(2),
// //         byType: byTypeFormatted,
// //       },
// //       assignments,
// //       pagination: { page, pageSize, total },
// //     };
// //   }

// //   // NEW - shows the full ticket story in one place: tickets credited
// //   // (won on the machines, tap-to-add) AND tickets redeemed (spent at
// //   // the prize counter). For every redeem row, resolves referenceId
// //   // ("redemption-{id}") back to the real RedemptionItem rows, the
// //   // same "follow the reference back to a real row" technique
// //   // getLostCardReport already uses for feeTransactionId - so this
// //   // shows the ACTUAL prizes given out, not just a ticket count.
// //   async getTokenRedeemReport(
// //     creator: CreatorContext,
// //     query: TokenRedeemReportQuery,
// //   ) {
// //     const locationFilter = this.resolveLocationFilter(
// //       creator,
// //       query.locationId,
// //     );

// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);
// //     const page = query.page ?? 1;
// //     const pageSize = query.pageSize ?? 50;

// //     const where: any = {
// //       type:
// //         query.direction === "credit"
// //           ? "ticket_credit"
// //           : query.direction === "redeem"
// //             ? "ticket_redeem"
// //             : { [Op.in]: ["ticket_credit", "ticket_redeem"] },
// //       createdAt: { [Op.between]: [startDate, endDate] },
// //     };
// //     if (locationFilter) where.locationId = locationFilter;

// //     const [rows, total] = await Promise.all([
// //       walletTransactionRepository.findForReport(
// //         creator.tenantId,
// //         where,
// //         pageSize,
// //         (page - 1) * pageSize,
// //       ),
// //       walletTransactionRepository.countForReport(creator.tenantId, where),
// //     ]);

// //     const cardIds = [...new Set(rows.map((r) => r.cardId))];
// //     const cards = cardIds.length
// //       ? await Card.findAll({ where: { id: cardIds } })
// //       : [];
// //     const cardMap = new Map(cards.map((c) => [c.id, c]));

// //     const customerIds = [
// //       ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
// //     ] as string[];
// //     const customers = customerIds.length
// //       ? await Customer.findAll({ where: { id: customerIds } })
// //       : [];
// //     const customerMap = new Map(customers.map((c) => [c.id, c]));

// //     const locationIds = [...new Set(rows.map((r) => r.locationId))];
// //     const locations = await Promise.all(
// //       locationIds.map((id) =>
// //         locationRepository.findByIdForTenant(creator.tenantId, id),
// //       ),
// //     );
// //     const locationMap = new Map(
// //       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
// //     );

// //     const staffIds = [
// //       ...new Set(rows.map((r) => r.cashierId).filter(Boolean)),
// //     ] as string[];
// //     const users = staffIds.length
// //       ? await User.findAll({ where: { id: staffIds } })
// //       : [];
// //     const userMap = new Map(users.map((u) => [u.id, u.name]));

// //     const redemptionIds = rows
// //       .filter((r) => r.type === "ticket_redeem")
// //       .map((r) => r.referenceId.replace("redemption-", ""));
// //     const redemptionItems = redemptionIds.length
// //       ? await RedemptionItem.findAll({
// //           where: { redemptionId: { [Op.in]: redemptionIds } },
// //         })
// //       : [];
// //     const itemsByRedemptionId = new Map<string, any[]>();
// //     for (const item of redemptionItems as any[]) {
// //       const list = itemsByRedemptionId.get(item.redemptionId) ?? [];
// //       list.push(item);
// //       itemsByRedemptionId.set(item.redemptionId, list);
// //     }

// //     const detailedRows = rows.map((r) => {
// //       const card = cardMap.get(r.cardId);
// //       const customer = card?.customerId
// //         ? customerMap.get(card.customerId)
// //         : null;
// //       const redemptionId =
// //         r.type === "ticket_redeem"
// //           ? r.referenceId.replace("redemption-", "")
// //           : null;
// //       const prizes = redemptionId
// //         ? (itemsByRedemptionId.get(redemptionId) ?? []).map((i: any) => ({
// //             prizeName: i.prizeName,
// //             qty: i.qty,
// //             ticketCost: i.ticketCost,
// //           }))
// //         : [];

// //       return {
// //         id: r.id,
// //         createdAt: r.createdAt,
// //         type: r.type,
// //         amountTickets: r.amountTickets,
// //         balanceAfterTickets: r.balanceAfterTickets,
// //         customerId: customer?.id ?? null,
// //         customerName: customer?.name ?? "—",
// //         customerPhone: customer?.phone ?? "—",
// //         cardId: card?.id ?? null,
// //         rfidUid: card?.rfidUid ?? "—",
// //         locationName: locationMap.get(r.locationId) ?? "—",
// //         staffName: r.cashierId
// //           ? (userMap.get(r.cashierId) ?? "Unknown")
// //           : "System",
// //         prizes,
// //       };
// //     });

// //     const allMatching = await walletTransactionRepository.findAllForReport(
// //       creator.tenantId,
// //       where,
// //     );
// //     const totalCredited = allMatching
// //       .filter((r) => r.type === "ticket_credit")
// //       .reduce((sum, r) => sum + r.amountTickets, 0);
// //     const totalRedeemed = allMatching
// //       .filter((r) => r.type === "ticket_redeem")
// //       .reduce((sum, r) => sum + r.amountTickets, 0);

// //     return {
// //       summary: {
// //         totalCredited,
// //         totalRedeemed,
// //         netTickets: totalCredited - totalRedeemed,
// //         transactionCount: allMatching.length,
// //       },
// //       transactions: detailedRows,
// //       pagination: { page, pageSize, total },
// //     };
// //   }

// //   // NEW - shows BOTH halves of direct selling in one report: a prize
// //   // handed over for cash instead of tickets, and a plain inventory
// //   // item sold outright. Summary breaks revenue down by which of the
// //   // two it actually came from, since that's what tells a manager
// //   // whether this feature is mostly saving lost redemption sales,
// //   // mostly moving inventory, or a genuine mix.
// //   async getDirectSaleReport(
// //     creator: CreatorContext,
// //     query: DirectSaleReportQuery,
// //   ) {
// //     const locationFilter = this.resolveLocationFilter(
// //       creator,
// //       query.locationId,
// //     );

// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);
// //     const page = query.page ?? 1;
// //     const pageSize = query.pageSize ?? 50;

// //     const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
// //     if (locationFilter) where.locationId = locationFilter;
// //     if (query.paymentMode) where.paymentMode = query.paymentMode;

// //     const itemInclude: any = { model: DirectSaleItem };
// //     if (query.source === "prize") {
// //       itemInclude.where = { prizeId: { [Op.ne]: null } };
// //       itemInclude.required = true;
// //     } else if (query.source === "inventory") {
// //       itemInclude.where = { inventoryItemId: { [Op.ne]: null } };
// //       itemInclude.required = true;
// //     }

// //     const [rows, total] = await Promise.all([
// //       // FIXED - same typing gap as the count() call below: distinct
// //       // is a valid Sequelize findAll() option at runtime, but this
// //       // model's generated FindOptions type doesn't include it either.
// //       DirectSale.findAll({
// //         where,
// //         include: [itemInclude],
// //         order: [["createdAt", "DESC"]],
// //         limit: pageSize,
// //         offset: (page - 1) * pageSize,
// //         distinct: true,
// //       } as any),
// //       // FIXED - distinct/col are valid Sequelize count() options at
// //       // runtime, but this model's generated TypeScript typings
// //       // (InferAttributes-based) don't include them in the count-
// //       // specific options type, causing a compile error. Same "cast
// //       // past a typing gap Sequelize itself doesn't fully cover"
// //       // pattern already used elsewhere in this codebase.
// //       DirectSale.count({
// //         where,
// //         include: query.source ? [{ ...itemInclude, attributes: [] }] : [],
// //         distinct: true,
// //         col: "id",
// //       } as any),
// //     ]);

// //     const customerIds = [
// //       ...new Set(rows.map((r: any) => r.customerId).filter(Boolean)),
// //     ] as string[];
// //     const customers = customerIds.length
// //       ? await Customer.findAll({ where: { id: customerIds } })
// //       : [];
// //     const customerMap = new Map(customers.map((c) => [c.id, c]));

// //     const cashierIds = [
// //       ...new Set(rows.map((r: any) => r.cashierId)),
// //     ] as string[];
// //     const users = cashierIds.length
// //       ? await User.findAll({ where: { id: cashierIds } })
// //       : [];
// //     const userMap = new Map(users.map((u) => [u.id, u.name]));

// //     const locationIds = [...new Set(rows.map((r: any) => r.locationId))];
// //     const locations = await Promise.all(
// //       locationIds.map((id) =>
// //         locationRepository.findByIdForTenant(creator.tenantId, id),
// //       ),
// //     );
// //     const locationMap = new Map(
// //       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
// //     );

// //     const detailedRows = rows.map((r: any) => {
// //       const customer = r.customerId ? customerMap.get(r.customerId) : null;
// //       const items = (r.DirectSaleItems ?? []).map((i: any) => ({
// //         itemName: i.itemName,
// //         source: i.prizeId ? "prize" : "inventory",
// //         qty: i.qty,
// //         unitPrice: i.unitPrice,
// //         lineTotal: i.lineTotal,
// //       }));
// //       return {
// //         id: r.id,
// //         createdAt: r.createdAt,
// //         totalAmount: r.totalAmount,
// //         paymentMode: r.paymentMode,
// //         receiptNumber: r.receiptNumber,
// //         notes: r.notes,
// //         customerId: r.customerId,
// //         customerName: customer?.name ?? null,
// //         customerPhone: customer?.phone ?? null,
// //         locationName: locationMap.get(r.locationId) ?? "—",
// //         cashierName: userMap.get(r.cashierId) ?? "Unknown",
// //         items,
// //       };
// //     });

// //     const allMatching = await DirectSale.findAll({
// //       where,
// //       include: [
// //         query.source
// //           ? { model: DirectSaleItem, where: itemInclude.where, required: true }
// //           : { model: DirectSaleItem },
// //       ],
// //     });

// //     let prizeRevenue = 0;
// //     let inventoryRevenue = 0;
// //     for (const sale of allMatching as any[]) {
// //       for (const item of sale.DirectSaleItems ?? []) {
// //         const lineTotal = parseFloat(item.lineTotal);
// //         if (item.prizeId) prizeRevenue += lineTotal;
// //         else inventoryRevenue += lineTotal;
// //       }
// //     }
// //     const totalRevenue = allMatching.reduce(
// //       (sum, r: any) => sum + parseFloat(r.totalAmount),
// //       0,
// //     );

// //     return {
// //       summary: {
// //         saleCount: allMatching.length,
// //         totalRevenue: totalRevenue.toFixed(2),
// //         prizeRevenue: prizeRevenue.toFixed(2),
// //         inventoryRevenue: inventoryRevenue.toFixed(2),
// //         averageSale:
// //           allMatching.length > 0
// //             ? (totalRevenue / allMatching.length).toFixed(2)
// //             : "0.00",
// //       },
// //       sales: detailedRows,
// //       pagination: { page, pageSize, total },
// //     };
// //   }
// //   // NEW - Card Reversal Report. Every transaction that has EVER been
// //   // reversed, filtered by when the reversal itself happened
// //   // (reversedAt), not when the original transaction happened - this
// //   // is an audit trail of reversal ACTIVITY in the selected range, not
// //   // "transactions from this range that later got reversed." Reuses
// //   // walletTransactionRepository's generic report helpers, same as
// //   // getPaymentReport above.
// //   async getCardReversalReport(
// //     creator: CreatorContext,
// //     query: CardReversalReportQuery,
// //   ) {
// //     const locationFilter = this.resolveLocationFilter(
// //       creator,
// //       query.locationId,
// //     );

// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);
// //     const page = query.page ?? 1;
// //     const pageSize = query.pageSize ?? 50;

// //     const where: any = {
// //       isReversed: true,
// //       reversedAt: { [Op.between]: [startDate, endDate] },
// //     };
// //     if (locationFilter) where.locationId = locationFilter;
// //     if (query.reason) where.reversalReason = query.reason;
// //     if (query.reversedBy) where.reversedBy = query.reversedBy;

// //     const [rows, total] = await Promise.all([
// //       walletTransactionRepository.findForReport(
// //         creator.tenantId,
// //         where,
// //         pageSize,
// //         (page - 1) * pageSize,
// //       ),
// //       walletTransactionRepository.countForReport(creator.tenantId, where),
// //     ]);

// //     const cardIds = [...new Set(rows.map((r) => r.cardId))];
// //     const cards = cardIds.length
// //       ? await Card.findAll({ where: { id: cardIds } })
// //       : [];
// //     const cardMap = new Map(cards.map((c) => [c.id, c]));

// //     const customerIds = [
// //       ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
// //     ] as string[];
// //     const customers = customerIds.length
// //       ? await Customer.findAll({ where: { id: customerIds } })
// //       : [];
// //     const customerMap = new Map(customers.map((c) => [c.id, c]));

// //     const deviceIds = [
// //       ...new Set(rows.map((r: any) => r.deviceId).filter(Boolean)),
// //     ] as string[];
// //     const devices = deviceIds.length
// //       ? await Device.findAll({
// //           where: { id: deviceIds },
// //           attributes: ["id", "name", "machineNo"],
// //         })
// //       : [];
// //     const deviceMap = new Map(devices.map((d) => [d.id, d]));

// //     const reversedByIds = [
// //       ...new Set(rows.map((r: any) => r.reversedBy).filter(Boolean)),
// //     ] as string[];
// //     const users = reversedByIds.length
// //       ? await User.findAll({ where: { id: reversedByIds } })
// //       : [];
// //     const userMap = new Map(users.map((u) => [u.id, u.name]));

// //     const locationIds = [...new Set(rows.map((r) => r.locationId))];
// //     const locations = await Promise.all(
// //       locationIds.map((id) =>
// //         locationRepository.findByIdForTenant(creator.tenantId, id),
// //       ),
// //     );
// //     const locationMap = new Map(
// //       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
// //     );

// //     const detailedRows = rows.map((r: any) => {
// //       const card = cardMap.get(r.cardId);
// //       const customer = card?.customerId
// //         ? customerMap.get(card.customerId)
// //         : null;
// //       const device = r.deviceId ? deviceMap.get(r.deviceId) : null;
// //       return {
// //         id: r.id,
// //         originalType: r.type,
// //         createdAt: r.createdAt,
// //         finalAmount: r.finalAmount,
// //         amountMain: r.amountMain,
// //         amountBonus: r.amountBonus,
// //         amountTickets: r.amountTickets,
// //         cardRfid: card?.rfidUid ?? "—",
// //         customerName: customer?.name ?? "Unknown",
// //         customerPhone: customer?.phone ?? "—",
// //         deviceName: device?.name ?? null,
// //         machineNo: device?.machineNo ?? null,
// //         locationName: locationMap.get(r.locationId) ?? "—",
// //         reversalReason: r.reversalReason,
// //         reversalRemarks: r.reversalRemarks,
// //         reversedAt: r.reversedAt,
// //         reversedByName: r.reversedBy
// //           ? (userMap.get(r.reversedBy) ?? "Unknown")
// //           : "Unknown",
// //       };
// //     });

// //     // Summary reflects the FULL filtered range, same pattern every
// //     // other report in this file follows.
// //     const allMatching = await walletTransactionRepository.findAllForReport(
// //       creator.tenantId,
// //       where,
// //     );
// //     const byReason: Record<string, number> = {
// //       wrong_package: 0,
// //       cashier_error: 0,
// //       customer_changed_mind: 0,
// //       duplicate_charge: 0,
// //       other: 0,
// //     };
// //     let totalAmountReversed = 0;
// //     const byStaffCount = new Map<string, number>();
// //     for (const t of allMatching as any[]) {
// //       const reason = t.reversalReason ?? "other";
// //       byReason[reason] = (byReason[reason] ?? 0) + 1;
// //       totalAmountReversed += parseFloat(t.finalAmount || "0");
// //       if (t.reversedBy) {
// //         byStaffCount.set(
// //           t.reversedBy,
// //           (byStaffCount.get(t.reversedBy) ?? 0) + 1,
// //         );
// //       }
// //     }
// //     const staffIdsForSummary = [...byStaffCount.keys()];
// //     const staffUsers = staffIdsForSummary.length
// //       ? await User.findAll({ where: { id: staffIdsForSummary } })
// //       : [];
// //     const staffNameMap = new Map(staffUsers.map((u) => [u.id, u.name]));
// //     const byStaff = [...byStaffCount.entries()]
// //       .map(([id, count]) => ({
// //         staffId: id,
// //         staffName: staffNameMap.get(id) ?? "Unknown",
// //         count,
// //       }))
// //       .sort((a, b) => b.count - a.count);

// //     return {
// //       summary: {
// //         totalReversals: allMatching.length,
// //         totalAmountReversed: totalAmountReversed.toFixed(2),
// //         byReason,
// //         byStaff,
// //       },
// //       reversals: detailedRows,
// //       pagination: { page, pageSize, total },
// //     };
// //   }
// //   // NEW - VIP Customer Report. Every customer currently flagged
// //   // isVip: true (set by evaluateVipStatusWithinTransaction whenever a
// //   // single recharge crosses the branch's vipThreshold), with their
// //   // spending pattern over the selected date range. Location scoping
// //   // filters WHICH customers show up (their registered branch), not
// //   // which transactions count - a VIP customer's activity across any
// //   // branch they've played at still shows in their own row.
// //   async getVipCustomerReport(
// //     creator: CreatorContext,
// //     query: VipCustomerReportQuery,
// //   ) {
// //     const locationFilter = this.resolveLocationFilter(
// //       creator,
// //       query.locationId,
// //     );
// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);
// //     const page = query.page ?? 1;
// //     const pageSize = query.pageSize ?? 25;

// //     const customerWhere: any = { tenantId: creator.tenantId, isVip: true };
// //     if (locationFilter) customerWhere.locationId = { [Op.in]: locationFilter };

// //     let vipCustomers = await Customer.findAll({ where: customerWhere });

// //     if (query.search) {
// //       const term = query.search.toLowerCase();
// //       vipCustomers = vipCustomers.filter(
// //         (c) =>
// //           (c.name ?? "").toLowerCase().includes(term) ||
// //           (c.phone ?? "").includes(term),
// //       );
// //     }

// //     const total = vipCustomers.length;
// //     if (total === 0) {
// //       return {
// //         summary: {
// //           totalVipCustomers: 0,
// //           totalRechargedInRange: "0.00",
// //           totalSpentInRange: "0.00",
// //         },
// //         customers: [],
// //         pagination: { page, pageSize, total: 0 },
// //       };
// //     }

// //     const sorted = [...vipCustomers].sort((a, b) =>
// //       (a.name ?? "").localeCompare(b.name ?? ""),
// //     );
// //     const pageCustomers = sorted.slice((page - 1) * pageSize, page * pageSize);
// //     const pageCustomerIds = pageCustomers.map((c) => c.id);

// //     const cards = await Card.findAll({
// //       where: { customerId: { [Op.in]: pageCustomerIds } },
// //     });
// //     const cardIds = cards.map((c) => c.id);
// //     const cardsByCustomer = new Map<string, any[]>();
// //     for (const c of cards) {
// //       if (!c.customerId) continue;
// //       const list = cardsByCustomer.get(c.customerId) ?? [];
// //       list.push(c);
// //       cardsByCustomer.set(c.customerId, list);
// //     }

// //     const txWhere: any = {
// //       cardId: { [Op.in]: cardIds },
// //       createdAt: { [Op.between]: [startDate, endDate] },
// //     };
// //     const txs = cardIds.length
// //       ? await walletTransactionRepository.findAllForReport(
// //           creator.tenantId,
// //           txWhere,
// //         )
// //       : [];
// //     const txsByCard = new Map<string, any[]>();
// //     for (const t of txs) {
// //       const list = txsByCard.get(t.cardId) ?? [];
// //       list.push(t);
// //       txsByCard.set(t.cardId, list);
// //     }

// //     const locationIds = [
// //       ...new Set(pageCustomers.map((c) => c.locationId).filter(Boolean)),
// //     ] as string[];
// //     const locations = await Promise.all(
// //       locationIds.map((id) =>
// //         locationRepository.findByIdForTenant(creator.tenantId, id),
// //       ),
// //     );
// //     const locationMap = new Map(
// //       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
// //     );

// //     let summaryRecharged = 0;
// //     let summarySpent = 0;

// //     const customersResult = pageCustomers
// //       .map((c) => {
// //         const myCards = cardsByCustomer.get(c.id) ?? [];
// //         const activeCard =
// //           myCards.find((cc) => cc.status === "active") ??
// //           myCards[myCards.length - 1];

// //         let recharged = 0;
// //         let spent = 0;
// //         let lastActivityAt: Date | null = null;
// //         for (const card of myCards) {
// //           const cardTxs = txsByCard.get(card.id) ?? [];
// //           for (const t of cardTxs) {
// //             const amt = parseFloat(t.finalAmount || "0");
// //             if (t.type === "recharge") recharged += amt;
// //             else if (t.type === "deduct") spent += amt;
// //             if (
// //               !lastActivityAt ||
// //               new Date(t.createdAt) > new Date(lastActivityAt)
// //             ) {
// //               lastActivityAt = t.createdAt;
// //             }
// //           }
// //         }
// //         summaryRecharged += recharged;
// //         summarySpent += spent;

// //         return {
// //           customerId: c.id,
// //           customerName: c.name,
// //           customerPhone: c.phone,
// //           locationName: c.locationId
// //             ? (locationMap.get(c.locationId) ?? "—")
// //             : "—",
// //           cardRfid: activeCard?.rfidUid ?? "—",
// //           currentMainBalance: activeCard?.mainBalance ?? "0.00",
// //           currentBonusBalance: activeCard?.bonusBalance ?? "0.00",
// //           currentTicketBalance: activeCard?.ticketBalance ?? 0,
// //           totalRechargedInRange: recharged.toFixed(2),
// //           totalSpentInRange: spent.toFixed(2),
// //           lastActivityAt,
// //         };
// //       })
// //       .sort(
// //         (a, b) => Number(b.totalSpentInRange) - Number(a.totalSpentInRange),
// //       );

// //     return {
// //       summary: {
// //         totalVipCustomers: total,
// //         totalRechargedInRange: summaryRecharged.toFixed(2),
// //         totalSpentInRange: summarySpent.toFixed(2),
// //       },
// //       customers: customersResult,
// //       pagination: { page, pageSize, total },
// //     };
// //   }
// //   // NEW - Peak Hours Report. Groups every paid play by the hour of
// //   // day it happened in, answering "when is the floor busiest" for
// //   // staffing decisions. Scoped to type: "deduct" only (a play), not
// //   // recharges/reversals - "when are people playing" is a different
// //   // question from "when do we collect payments."
// //   async getPeakHoursReport(
// //     creator: CreatorContext,
// //     query: { startDate: string; endDate: string; locationId?: string },
// //   ) {
// //     const locationFilter = this.resolveLocationFilter(
// //       creator,
// //       query.locationId,
// //     );
// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);

// //     const where: any = {
// //       type: "deduct",
// //       createdAt: { [Op.between]: [startDate, endDate] },
// //     };
// //     if (locationFilter) where.locationId = locationFilter;

// //     const txs = await walletTransactionRepository.findAllForReport(
// //       creator.tenantId,
// //       where,
// //     );

// //     // 24 buckets, one per hour of day (0-23), aggregated across every
// //     // day in the range - "6 PM is busy" regardless of which specific
// //     // date it fell on.
// //     const hourly = Array.from({ length: 24 }, (_, hour) => ({
// //       hour,
// //       totalPlays: 0,
// //       totalRevenue: 0,
// //     }));

// //     for (const t of txs as any[]) {
// //       // FIXED - was `new Date(t.createdAt).getHours()`, which reads
// //       // the hour in the SERVER's own timezone (UTC on Railway), not
// //       // IST - a 9 PM IST sale was bucketed as 3 PM, and anything in
// //       // the first ~5.5 hours of the IST day rolled onto the wrong
// //       // hour-of-day bucket entirely. istHour (date.util.ts) is the
// //       // correct, IST-aware equivalent.
// //       const hour = istHour(new Date(t.createdAt));
// //       hourly[hour].totalPlays += 1;
// //       hourly[hour].totalRevenue += parseFloat(t.finalAmount || "0");
// //     }

// //     const formatted = hourly.map((h) => ({
// //       hour: h.hour,
// //       label: this.formatHourLabel(h.hour),
// //       totalPlays: h.totalPlays,
// //       totalRevenue: Number(h.totalRevenue.toFixed(2)),
// //     }));

// //     const peakHour = [...formatted].sort(
// //       (a, b) => b.totalPlays - a.totalPlays,
// //     )[0];

// //     // Also break down by day-of-week (0=Sunday...6=Saturday) - useful
// //     // for "are weekends busier than weekdays" at a glance, without a
// //     // separate endpoint.
// //     const dayOfWeek = Array.from({ length: 7 }, (_, day) => ({
// //       day,
// //       label: [
// //         "Sunday",
// //         "Monday",
// //         "Tuesday",
// //         "Wednesday",
// //         "Thursday",
// //         "Friday",
// //         "Saturday",
// //       ][day],
// //       totalPlays: 0,
// //       totalRevenue: 0,
// //     }));
// //     for (const t of txs as any[]) {
// //       // FIXED - was `new Date(t.createdAt).getDay()`, same UTC-vs-IST
// //       // bug as the hourly bucketing above: a 1 AM IST Tuesday
// //       // transaction is 7:30 PM UTC Monday, so getDay() was silently
// //       // attributing early-morning sales to the PREVIOUS calendar day.
// //       const day = istDayOfWeek(new Date(t.createdAt));
// //       dayOfWeek[day].totalPlays += 1;
// //       dayOfWeek[day].totalRevenue += parseFloat(t.finalAmount || "0");
// //     }
// //     const dayOfWeekFormatted = dayOfWeek.map((d) => ({
// //       ...d,
// //       totalRevenue: Number(d.totalRevenue.toFixed(2)),
// //     }));

// //     return {
// //       summary: {
// //         totalPlays: txs.length,
// //         totalRevenue: Number(
// //           (txs as any[])
// //             .reduce((sum, t) => sum + parseFloat(t.finalAmount || "0"), 0)
// //             .toFixed(2),
// //         ),
// //         peakHour: peakHour
// //           ? { label: peakHour.label, totalPlays: peakHour.totalPlays }
// //           : null,
// //       },
// //       hourly: formatted,
// //       dayOfWeek: dayOfWeekFormatted,
// //     };
// //   }

// //   private formatHourLabel(hour: number): string {
// //     const period = hour < 12 ? "AM" : "PM";
// //     const display = hour % 12 === 0 ? 12 : hour % 12;
// //     return `${display} ${period}`;
// //   }
// //   // NEW - Staff Performance Report. Aggregates every staff-initiated
// //   // transaction (cashierId present - excludes system-generated
// //   // "deduct" rows from device taps, which have no cashier) by who
// //   // processed it. Pagination is over the STAFF list, not raw
// //   // transactions - same reasoning as Game Report's per-device
// //   // pagination: the aggregated array is bounded by staff count (tens,
// //   // not thousands), so slicing in memory after one query is both
// //   // correct and cheap.
// //   async getStaffPerformanceReport(
// //     creator: CreatorContext,
// //     query: StaffPerformanceReportQuery,
// //   ) {
// //     const locationFilter = this.resolveLocationFilter(
// //       creator,
// //       query.locationId,
// //     );
// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);
// //     const page = query.page ?? 1;
// //     const pageSize = query.pageSize ?? 25;

// //     const emptyResult = {
// //       summary: { totalStaff: 0, totalCollection: "0.00", totalTransactions: 0 },
// //       staff: [] as any[],
// //       pagination: { total: 0, page, pageSize, totalPages: 1 },
// //     };

// //     const where: any = {
// //       cashierId: { [Op.ne]: null },
// //       createdAt: { [Op.between]: [startDate, endDate] },
// //     };
// //     if (locationFilter) where.locationId = locationFilter;

// //     const txs = await walletTransactionRepository.findAllForReport(
// //       creator.tenantId,
// //       where,
// //     );

// //     // Separately fetch reversals PERFORMED by staff in this range -
// //     // a different action (reversedBy) from the transactions above
// //     // (cashierId), so it needs its own query rather than being
// //     // folded into the same where clause.
// //     const reversalWhere: any = {
// //       isReversed: true,
// //       reversedBy: { [Op.ne]: null },
// //       reversedAt: { [Op.between]: [startDate, endDate] },
// //     };
// //     if (locationFilter) reversalWhere.locationId = locationFilter;
// //     const reversalTxs = await walletTransactionRepository.findAllForReport(
// //       creator.tenantId,
// //       reversalWhere,
// //     );

// //     if (txs.length === 0 && reversalTxs.length === 0) return emptyResult;

// //     const groups = new Map<string, any>();
// //     const ensureGroup = (staffId: string, fallbackDate: Date) => {
// //       if (!groups.has(staffId)) {
// //         groups.set(staffId, {
// //           staffId,
// //           transactionCount: 0,
// //           totalCollection: 0,
// //           rechargeCount: 0,
// //           rechargeAmount: 0,
// //           reissueCount: 0,
// //           reissueFeeAmount: 0,
// //           ticketsAdded: 0,
// //           reversalsPerformed: 0,
// //           lastActivityAt: fallbackDate,
// //         });
// //       }
// //       return groups.get(staffId);
// //     };

// //     for (const t of txs as any[]) {
// //       const g = ensureGroup(t.cashierId, t.createdAt);
// //       g.transactionCount += 1;
// //       const amt = parseFloat(t.finalAmount || "0");
// //       if (new Date(t.createdAt) > new Date(g.lastActivityAt)) {
// //         g.lastActivityAt = t.createdAt;
// //       }
// //       if (t.type === "recharge") {
// //         g.rechargeCount += 1;
// //         g.rechargeAmount += amt;
// //         g.totalCollection += amt;
// //       } else if (t.type === "reissue_fee") {
// //         g.reissueCount += 1;
// //         g.reissueFeeAmount += amt;
// //         g.totalCollection += amt;
// //       } else if (t.type === "ticket_credit") {
// //         g.ticketsAdded += t.amountTickets || 0;
// //       }
// //     }

// //     for (const t of reversalTxs as any[]) {
// //       const g = ensureGroup(t.reversedBy, t.reversedAt);
// //       g.reversalsPerformed += 1;
// //       if (new Date(t.reversedAt) > new Date(g.lastActivityAt)) {
// //         g.lastActivityAt = t.reversedAt;
// //       }
// //     }

// //     const staffIds = [...groups.keys()];
// //     const users = staffIds.length
// //       ? await User.findAll({ where: { id: staffIds } })
// //       : [];
// //     const userMap = new Map(users.map((u) => [u.id, u.name]));

// //     const allStaff = [...groups.values()]
// //       .map((g) => ({
// //         staffId: g.staffId,
// //         staffName: userMap.get(g.staffId) ?? "Unknown",
// //         transactionCount: g.transactionCount,
// //         totalCollection: Number(g.totalCollection.toFixed(2)),
// //         rechargeCount: g.rechargeCount,
// //         rechargeAmount: Number(g.rechargeAmount.toFixed(2)),
// //         reissueCount: g.reissueCount,
// //         reissueFeeAmount: Number(g.reissueFeeAmount.toFixed(2)),
// //         ticketsAdded: g.ticketsAdded,
// //         reversalsPerformed: g.reversalsPerformed,
// //         lastActivityAt: g.lastActivityAt,
// //       }))
// //       .sort((a, b) => b.totalCollection - a.totalCollection);

// //     const total = allStaff.length;
// //     const totalPages = Math.max(1, Math.ceil(total / pageSize));
// //     const staff = allStaff.slice((page - 1) * pageSize, page * pageSize);

// //     return {
// //       summary: {
// //         totalStaff: allStaff.length,
// //         totalCollection: allStaff
// //           .reduce((sum, s) => sum + s.totalCollection, 0)
// //           .toFixed(2),
// //         totalTransactions: allStaff.reduce(
// //           (sum, s) => sum + s.transactionCount,
// //           0,
// //         ),
// //       },
// //       staff,
// //       pagination: { total, page, pageSize, totalPages },
// //     };
// //   }

// //   // NEW - Branch Comparison Report. Every branch the caller can see
// //   // (all branches tenant-wide for tenant_super_admin, only their
// //   // assigned branches for location_admin), WITH zero-activity
// //   // branches still included - a branch that genuinely had no plays
// //   // this range is itself a useful signal, not something to silently
// //   // omit from the comparison. Pagination is over the branch list,
// //   // which for any real tenant is small (tens at most).
// //   async getBranchComparisonReport(
// //     creator: CreatorContext,
// //     query: BranchComparisonReportQuery,
// //   ) {
// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);
// //     const page = query.page ?? 1;
// //     const pageSize = query.pageSize ?? 25;

// //     const locationWhere: any = { tenantId: creator.tenantId };
// //     if (creator.role !== "tenant_super_admin") {
// //       locationWhere.id = { [Op.in]: creator.locationIds };
// //     }
// //     const allLocations = await Location.findAll({ where: locationWhere });

// //     if (allLocations.length === 0) {
// //       return {
// //         summary: { totalBranches: 0, totalRevenue: "0.00", totalPlays: 0 },
// //         branches: [],
// //         pagination: { total: 0, page, pageSize, totalPages: 1 },
// //       };
// //     }

// //     const locationIds = allLocations.map((l) => l.id);
// //     const where: any = {
// //       locationId: { [Op.in]: locationIds },
// //       createdAt: { [Op.between]: [startDate, endDate] },
// //     };
// //     const txs = await walletTransactionRepository.findAllForReport(
// //       creator.tenantId,
// //       where,
// //     );

// //     const stats = new Map<
// //       string,
// //       {
// //         totalPlays: number;
// //         totalRevenue: number;
// //         totalRecharged: number;
// //         uniqueCustomers: Set<string>;
// //       }
// //     >();
// //     for (const loc of allLocations) {
// //       stats.set(loc.id, {
// //         totalPlays: 0,
// //         totalRevenue: 0,
// //         totalRecharged: 0,
// //         uniqueCustomers: new Set(),
// //       });
// //     }
// //     for (const t of txs as any[]) {
// //       const s = stats.get(t.locationId);
// //       if (!s) continue;
// //       const amt = parseFloat(t.finalAmount || "0");
// //       if (t.type === "deduct") {
// //         s.totalPlays += 1;
// //         s.totalRevenue += amt;
// //         s.uniqueCustomers.add(t.cardId);
// //       } else if (t.type === "recharge") {
// //         s.totalRecharged += amt;
// //       }
// //     }

// //     const allBranches = allLocations
// //       .map((loc) => {
// //         const s = stats.get(loc.id)!;
// //         return {
// //           locationId: loc.id,
// //           locationName: loc.name,
// //           totalPlays: s.totalPlays,
// //           totalRevenue: Number(s.totalRevenue.toFixed(2)),
// //           totalRecharged: Number(s.totalRecharged.toFixed(2)),
// //           uniqueCustomers: s.uniqueCustomers.size,
// //         };
// //       })
// //       .sort((a, b) => b.totalRevenue - a.totalRevenue);

// //     const total = allBranches.length;
// //     const totalPages = Math.max(1, Math.ceil(total / pageSize));
// //     const branches = allBranches.slice((page - 1) * pageSize, page * pageSize);

// //     return {
// //       summary: {
// //         totalBranches: allBranches.length,
// //         totalRevenue: allBranches
// //           .reduce((sum, b) => sum + b.totalRevenue, 0)
// //           .toFixed(2),
// //         totalPlays: allBranches.reduce((sum, b) => sum + b.totalPlays, 0),
// //       },
// //       branches,
// //       pagination: { total, page, pageSize, totalPages },
// //     };
// //   }

// //   // NEW - New vs Returning Customer Report. "New" means the
// //   // customer's OWN account was created within the selected date
// //   // range (Customer.createdAt) - not their first transaction, since
// //   // a customer can be registered without immediately playing.
// //   // "Returning" means they transacted in this range but their
// //   // account predates it. This deliberately does NOT require a
// //   // transaction to count as "new" - a walk-in who registers but
// //   // hasn't recharged yet is still a genuinely new customer for
// //   // growth-tracking purposes.
// //   async getNewVsReturningReport(
// //     creator: CreatorContext,
// //     query: NewVsReturningReportQuery,
// //   ) {
// //     const locationFilter = this.resolveLocationFilter(
// //       creator,
// //       query.locationId,
// //     );
// //     const startDate = istStart(query.startDate);
// //     const endDate = istEnd(query.endDate);
// //     const page = query.page ?? 1;
// //     const pageSize = query.pageSize ?? 25;

// //     const customerWhere: any = { tenantId: creator.tenantId };
// //     if (locationFilter) {
// //       customerWhere.locationId = Array.isArray(locationFilter)
// //         ? { [Op.in]: locationFilter }
// //         : locationFilter;
// //     }

// //     const newCustomerWhere: any = {
// //       ...customerWhere,
// //       createdAt: { [Op.between]: [startDate, endDate] },
// //     };
// //     const newCustomers = await Customer.findAll({ where: newCustomerWhere });
// //     const newCustomerIds = new Set(newCustomers.map((c) => c.id));

// //     // Returning = transacted in range AND their account predates
// //     // the range start. Found via transactions (not a customer-table
// //     // date filter), since "returning" is inherently about ACTIVITY,
// //     // not registration.
// //     const txWhere: any = { createdAt: { [Op.between]: [startDate, endDate] } };
// //     if (locationFilter) txWhere.locationId = locationFilter;
// //     const txs = await walletTransactionRepository.findAllForReport(
// //       creator.tenantId,
// //       txWhere,
// //     );

// //     const cardIds = [...new Set(txs.map((t) => t.cardId))];
// //     const cards = cardIds.length
// //       ? await Card.findAll({ where: { id: cardIds } })
// //       : [];
// //     const cardMap = new Map(cards.map((c) => [c.id, c]));

// //     const activeCustomerIds = new Set<string>();
// //     for (const t of txs) {
// //       const card = cardMap.get(t.cardId);
// //       if (card?.customerId) activeCustomerIds.add(card.customerId);
// //     }

// //     const returningCustomerIds = [...activeCustomerIds].filter(
// //       (id) => !newCustomerIds.has(id),
// //     );
// //     const returningCustomers = returningCustomerIds.length
// //       ? await Customer.findAll({ where: { id: returningCustomerIds } })
// //       : [];

// //     // Per-customer transaction totals, needed for both segments'
// //     // detail rows.
// //     const spendByCustomer = new Map<
// //       string,
// //       { recharged: number; spent: number; lastActivityAt: Date }
// //     >();
// //     for (const t of txs) {
// //       const card = cardMap.get(t.cardId);
// //       if (!card?.customerId) continue;
// //       if (!spendByCustomer.has(card.customerId)) {
// //         spendByCustomer.set(card.customerId, {
// //           recharged: 0,
// //           spent: 0,
// //           lastActivityAt: t.createdAt,
// //         });
// //       }
// //       const s = spendByCustomer.get(card.customerId)!;
// //       const amt = parseFloat(t.finalAmount || "0");
// //       if (t.type === "recharge") s.recharged += amt;
// //       else if (t.type === "deduct") s.spent += amt;
// //       if (new Date(t.createdAt) > new Date(s.lastActivityAt)) {
// //         s.lastActivityAt = t.createdAt;
// //       }
// //     }

// //     const buildRow = (c: any, segment: "new" | "returning") => {
// //       const s = spendByCustomer.get(c.id);
// //       return {
// //         customerId: c.id,
// //         customerName: c.name,
// //         customerPhone: c.phone,
// //         segment,
// //         registeredAt: c.createdAt,
// //         totalRecharged: (s?.recharged ?? 0).toFixed(2),
// //         totalSpent: (s?.spent ?? 0).toFixed(2),
// //         lastActivityAt: s?.lastActivityAt ?? null,
// //       };
// //     };

// //     let allRows = [
// //       ...newCustomers.map((c) => buildRow(c, "new")),
// //       ...returningCustomers.map((c) => buildRow(c, "returning")),
// //     ];

// //     if (query.segment) {
// //       allRows = allRows.filter((r) => r.segment === query.segment);
// //     }
// //     allRows.sort(
// //       (a, b) =>
// //         new Date(b.lastActivityAt ?? b.registeredAt).getTime() -
// //         new Date(a.lastActivityAt ?? a.registeredAt).getTime(),
// //     );

// //     const total = allRows.length;
// //     const totalPages = Math.max(1, Math.ceil(total / pageSize));
// //     const customers = allRows.slice((page - 1) * pageSize, page * pageSize);

// //     return {
// //       summary: {
// //         totalNew: newCustomers.length,
// //         totalReturning: returningCustomers.length,
// //         newCustomerRevenue: newCustomers
// //           .reduce((sum, c) => sum + (spendByCustomer.get(c.id)?.spent ?? 0), 0)
// //           .toFixed(2),
// //         returningCustomerRevenue: returningCustomers
// //           .reduce((sum, c) => sum + (spendByCustomer.get(c.id)?.spent ?? 0), 0)
// //           .toFixed(2),
// //       },
// //       customers,
// //       pagination: { total, page, pageSize, totalPages },
// //     };
// //   }
// // }

// // export default new ReportService();

// // export default new ReportService();
// import { Op } from "sequelize";
// import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// import paymentSplitRepository from "../repositories/paymentSplit.repository";
// import cardReissueRepository from "../repositories/cardReissue.repository";
// import customerPackageRepository from "../repositories/customerPackage.repository";
// import { LocationRepository } from "../repositories/location.repository";
// import Device from "../db/models/device";
// import { istStart, istEnd, istHour, istDayOfWeek } from "../utils/date.util";
// import { getPartyCollection } from "./partyCollection.service";

// import { ForbiddenError } from "../utils/errors/app.error";
// import User from "../db/models/user";
// import Customer from "../db/models/customer";
// import Card from "../db/models/card";
// import CardResetLog from "../db/models/cardResetingLog";
// import RedemptionItem from "../db/models/redemptionItem";
// import DirectSale from "../db/models/directSale";
// import DirectSaleItem from "../db/models/directSaleItem";
// import PaymentSplit from "../db/models/paymentSplit";
// import CardReissue from "../db/models/cardReissue";
// import Location from "../db/models/location";
// import {
//   PaymentReportQuery,
//   LostCardReportQuery,
//   CustomerActivityReportQuery,
//   CustomerPackageReportQuery,
//   TokenRedeemReportQuery,
//   DirectSaleReportQuery,
//   CardReversalReportQuery,
//   VipCustomerReportQuery,
//   NewVsReturningReportQuery,
//   BranchComparisonReportQuery,
//   StaffPerformanceReportQuery,
// } from "../dto/report.dto";

// const locationRepository = new LocationRepository();

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// class ReportService {
//   private resolveLocationFilter(
//     creator: CreatorContext,
//     requestedLocationId?: string,
//   ): string[] | undefined {
//     if (creator.role === "tenant_super_admin") {
//       return requestedLocationId ? [requestedLocationId] : undefined;
//     }
//     if (
//       requestedLocationId &&
//       !creator.locationIds.includes(requestedLocationId)
//     ) {
//       throw new ForbiddenError(
//         "You don't have access to that branch's reports",
//       );
//     }
//     return creator.locationIds;
//   }

//   async getPaymentReport(creator: CreatorContext, query: PaymentReportQuery) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );

//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 50;

//     const where: any = {
//       type: "recharge",
//       createdAt: { [Op.between]: [startDate, endDate] },
//     };
//     if (locationFilter) where.locationId = locationFilter;
//     if (query.paymentMode) where.paymentMode = query.paymentMode;
//     if (query.cashierId) where.cashierId = query.cashierId;
//     if (!query.includeReversed) where.isReversed = false;

//     const [rows, total] = await Promise.all([
//       walletTransactionRepository.findForReport(
//         creator.tenantId,
//         where,
//         pageSize,
//         (page - 1) * pageSize,
//       ),
//       walletTransactionRepository.countForReport(creator.tenantId, where),
//     ]);

//     // MOVED UP (was fetched further down) - the online list below needs the
//     // full result set before the card / customer lookups run.
//     const allMatching = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );
//     // NEW - online (app / Razorpay) payments: no cashier is involved, so
//     // nobody at the counter knows where this money came from. Newest first,
//     // capped so a very long range cannot make the response huge (the totals
//     // below always count every one).
//     const ONLINE_LIST_CAP = 200;
//     const onlineAll = allMatching.filter((t) => t.cashierId === null);
//     const onlineListTxs = [...onlineAll]
//       .sort(
//         (a, b) =>
//           new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
//       )
//       .slice(0, ONLINE_LIST_CAP);

//     const cashierIds = [
//       ...new Set(rows.map((r) => r.cashierId).filter(Boolean)),
//     ] as string[];
//     const reversedByIds = [
//       ...new Set(rows.map((r) => (r as any).reversedBy).filter(Boolean)),
//     ] as string[];
//     const allUserIds = [...new Set([...cashierIds, ...reversedByIds])];
//     const users = allUserIds.length
//       ? await User.findAll({ where: { id: allUserIds } })
//       : [];
//     const userMap = new Map(users.map((u) => [u.id, u.name]));

//     const locationIds = [
//       ...new Set([...rows, ...onlineListTxs].map((r) => r.locationId)),
//     ];
//     const locations = await Promise.all(
//       locationIds.map((id) =>
//         locationRepository.findByIdForTenant(creator.tenantId, id),
//       ),
//     );
//     const locationMap = new Map(
//       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
//     );

//     // NEW - which card / which customer each payment was for (display
//     // only). Wallet transaction -> card -> customer, all tenant-scoped,
//     // and a missing/unassigned card or customer just shows "—".
//     //
//     // A card's CURRENT customer is not always who paid: when a card is
//     // reset or recycled, card.customerId is cleared and the card can go
//     // to someone else. Every such reset writes a card_reset_logs row
//     // holding the customer it had until that moment, so for a payment
//     // made BEFORE a later reset, the owner at payment time is that log's
//     // previousCustomerId (the first reset after the payment); only a
//     // payment made after the card's last reset belongs to the current
//     // customer. Read-only - no schema change.
//     const cardIds = [
//       ...new Set(
//         [...rows, ...onlineListTxs].map((r) => r.cardId).filter(Boolean),
//       ),
//     ] as string[];
//     const cards = cardIds.length
//       ? await Card.findAll({
//           where: { id: cardIds, tenantId: creator.tenantId },
//         })
//       : [];
//     const cardMap = new Map(cards.map((c) => [c.id, c]));
//     const resetLogs = cardIds.length
//       ? await CardResetLog.findAll({
//           where: { cardId: cardIds, tenantId: creator.tenantId },
//           order: [["createdAt", "ASC"]],
//         })
//       : [];
//     const resetsByCard = new Map<string, CardResetLog[]>();
//     for (const log of resetLogs) {
//       const list = resetsByCard.get(log.cardId) ?? [];
//       list.push(log);
//       resetsByCard.set(log.cardId, list);
//     }
//     const ownerAt = (cardId: string, paidAt: Date): string | null => {
//       const nextReset = (resetsByCard.get(cardId) ?? []).find(
//         (l) => new Date(l.createdAt).getTime() > new Date(paidAt).getTime(),
//       );
//       if (nextReset) return nextReset.previousCustomerId;
//       return cardMap.get(cardId)?.customerId ?? null;
//     };
//     const customerIds = [
//       ...new Set(
//         [
//           ...cards.map((c) => c.customerId),
//           ...resetLogs.map((l) => l.previousCustomerId),
//         ].filter(Boolean),
//       ),
//     ] as string[];
//     const customers = customerIds.length
//       ? await Customer.findAll({
//           where: { id: customerIds, tenantId: creator.tenantId },
//         })
//       : [];
//     const customerNameMap = new Map(customers.map((c) => [c.id, c.name]));

//     const detailedRows = await Promise.all(
//       rows.map(async (r) => {
//         const splits =
//           r.paymentMode === "MIXED"
//             ? await paymentSplitRepository.findByTransaction(
//                 creator.tenantId,
//                 r.id,
//               )
//             : [];
//         const card = r.cardId ? cardMap.get(r.cardId) : undefined;
//         const ownerId = r.cardId ? ownerAt(r.cardId, r.createdAt) : null;
//         return {
//           id: r.id,
//           createdAt: r.createdAt,
//           finalAmount: r.finalAmount,
//           amountMain: r.amountMain,
//           amountBonus: r.amountBonus,
//           paymentMode: r.paymentMode,
//           isReversed: (r as any).isReversed,
//           locationName: locationMap.get(r.locationId) ?? "—",
//           customerName: ownerId ? (customerNameMap.get(ownerId) ?? "—") : "—",
//           cardRfid: card?.rfidUid ?? "—",
//           cashierName: r.cashierId
//             ? (userMap.get(r.cashierId) ?? "Unknown")
//             : "System",
//           splits: splits.map((s) => ({
//             paymentMode: s.paymentMode,
//             amount: s.amount,
//           })),
//           reversal: (r as any).isReversed
//             ? {
//                 reason: (r as any).reversalReason,
//                 remarks: (r as any).reversalRemarks,
//                 reversedAt: (r as any).reversedAt,
//                 reversedByName: (r as any).reversedBy
//                   ? (userMap.get((r as any).reversedBy) ?? "Unknown")
//                   : null,
//               }
//             : null,
//         };
//       }),
//     );

//     const byTender: Record<string, number> = { CASH: 0, CARD: 0, UPI: 0 };

//     for (const t of allMatching) {
//       if (t.paymentMode === "MIXED") {
//         const splits = await paymentSplitRepository.findByTransaction(
//           creator.tenantId,
//           t.id,
//         );
//         for (const s of splits) {
//           byTender[s.paymentMode] =
//             (byTender[s.paymentMode] ?? 0) + parseFloat(s.amount);
//         }
//       } else if (t.paymentMode) {
//         byTender[t.paymentMode] =
//           (byTender[t.paymentMode] ?? 0) + parseFloat(t.finalAmount);
//       }
//     }

//     const totalCollected = Object.values(byTender).reduce((a, b) => a + b, 0);
//     const transactionCount = allMatching.length;

//     const reversedCount = await walletTransactionRepository.countForReport(
//       creator.tenantId,
//       {
//         ...where,
//         isReversed: true,
//       },
//     );

//     // NEW - party payments (booking_payments) were never part of this
//     // report, so a day with a Rs.32,100 party showed only the card money.
//     // They are returned SEPARATELY (not mixed into the paginated card
//     // rows above, and not added into totalCollected, so every existing
//     // number keeps its meaning) and the screen shows them as their own
//     // block with a combined grand total.
//     // Same filters as the report: branch, cashier (= who took the
//     // payment) and payment mode. A "MIXED" filter can never match a party
//     // payment (they are always one mode), so it yields none.
//     const partyTenderFilter =
//       query.paymentMode === "CASH" ||
//       query.paymentMode === "CARD" ||
//       query.paymentMode === "UPI"
//         ? (query.paymentMode.toLowerCase() as "cash" | "card" | "upi")
//         : undefined;
//     const party =
//       query.paymentMode && !partyTenderFilter
//         ? null
//         : await getPartyCollection({
//             tenantId: creator.tenantId,
//             locationIds: locationFilter,
//             from: startDate,
//             to: endDate,
//             recordedBy: query.cashierId,
//             tender: partyTenderFilter,
//             withRows: true,
//           });
//     const partyTotal = party?.total ?? 0;

//     // NEW - online money per tender (online payments are always a single
//     // CARD or UPI tender, never MIXED). In-store = summary - online.
//     const onlineByTender: Record<string, number> = { CASH: 0, CARD: 0, UPI: 0 };
//     let onlineTotal = 0;
//     for (const t of onlineAll) {
//       const amt = parseFloat(t.finalAmount);
//       onlineTotal += amt;
//       if (t.paymentMode && t.paymentMode !== "MIXED") {
//         onlineByTender[t.paymentMode] =
//           (onlineByTender[t.paymentMode] ?? 0) + amt;
//       }
//     }
//     const onlinePayments = onlineListTxs.map((t) => {
//       const ownerId = t.cardId ? ownerAt(t.cardId, t.createdAt) : null;
//       const original = (t as any).originalPaymentMode as string | null;
//       return {
//         id: t.id,
//         createdAt: t.createdAt,
//         amount: t.finalAmount,
//         tender: t.paymentMode,
//         // set when staff corrected the mode afterwards (e.g. UPI -> CARD)
//         originalTender:
//           original && original !== t.paymentMode ? original : null,
//         customerName: ownerId ? (customerNameMap.get(ownerId) ?? "—") : "—",
//         cardRfid: t.cardId ? (cardMap.get(t.cardId)?.rfidUid ?? "—") : "—",
//         locationName: locationMap.get(t.locationId) ?? "—",
//         isReversed: !!(t as any).isReversed,
//       };
//     });

//     // ─────────────────────────────────────────────────────────────────
//     // NEW - the two kinds of in-store money that were never in this report:
//     //   * direct sales (a toy / water bottle sold outright), and
//     //   * card replacement (reissue) fees - these are wallet transactions
//     //     of type "reissue_fee", not "recharge", so the query above skips them.
//     // Both are returned as their OWN blocks (like online / party above) and
//     // folded into `overall`, so every existing number keeps its meaning and
//     // "Total Collected" can finally match the EOD report and the shift total.
//     // Same filters as the report: branch, cashier, payment mode, and the
//     // "include reversed" switch (direct sales cannot be reversed).
//     // Money is added up in whole paise so the totals never drift.
//     // ─────────────────────────────────────────────────────────────────
//     const SIDE_LIST_CAP = 200;
//     const toPaise = (v: unknown) => Math.round((Number(v) || 0) * 100);
//     const money = (paise: number) => (paise / 100).toFixed(2);
//     const emptyTender = () =>
//       ({ CASH: 0, CARD: 0, UPI: 0 }) as Record<string, number>;

//     const dsWhere: any = {
//       tenantId: creator.tenantId,
//       createdAt: { [Op.between]: [startDate, endDate] },
//     };
//     if (locationFilter) dsWhere.locationId = locationFilter;
//     if (query.paymentMode) dsWhere.paymentMode = query.paymentMode;
//     if (query.cashierId) dsWhere.cashierId = query.cashierId;
//     const directSalesAll = await DirectSale.findAll({
//       where: dsWhere,
//       order: [["createdAt", "DESC"]],
//     });

//     const reissueWhere: any = {
//       type: "reissue_fee",
//       createdAt: { [Op.between]: [startDate, endDate] },
//     };
//     if (locationFilter) reissueWhere.locationId = locationFilter;
//     if (query.paymentMode) reissueWhere.paymentMode = query.paymentMode;
//     if (query.cashierId) reissueWhere.cashierId = query.cashierId;
//     if (!query.includeReversed) reissueWhere.isReversed = false;
//     const reissueAll = (
//       await walletTransactionRepository.findAllForReport(
//         creator.tenantId,
//         reissueWhere,
//       )
//     ).sort(
//       (a, b) =>
//         new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
//     );

//     // One query for every split row of both kinds (a split sale has one row
//     // per mode it was paid in).
//     const splitsFor = async (
//       ids: string[],
//       sourceType: "direct_sale" | "wallet_transaction",
//     ) => {
//       const map = new Map<string, { paymentMode: string; amount: string }[]>();
//       if (!ids.length) return map;
//       const rowsS = await PaymentSplit.findAll({
//         where: { tenantId: creator.tenantId, sourceType, transactionId: ids },
//       });
//       for (const r of rowsS) {
//         const list = map.get(r.transactionId) ?? [];
//         list.push({ paymentMode: r.paymentMode, amount: r.amount });
//         map.set(r.transactionId, list);
//       }
//       return map;
//     };
//     const dsSplits = await splitsFor(
//       directSalesAll.filter((d) => d.paymentMode === "MIXED").map((d) => d.id),
//       "direct_sale",
//     );
//     const reissueSplits = await splitsFor(
//       reissueAll.filter((t) => t.paymentMode === "MIXED").map((t) => t.id),
//       "wallet_transaction",
//     );

//     const tenderPaise = (
//       list: { paymentMode: string | null; amount: string; id: string }[],
//       splitMap: Map<string, { paymentMode: string; amount: string }[]>,
//     ) => {
//       const acc = emptyTender();
//       for (const t of list) {
//         if (t.paymentMode === "MIXED") {
//           for (const sp of splitMap.get(t.id) ?? []) {
//             acc[sp.paymentMode] =
//               (acc[sp.paymentMode] ?? 0) + toPaise(sp.amount);
//           }
//         } else if (t.paymentMode) {
//           acc[t.paymentMode] = (acc[t.paymentMode] ?? 0) + toPaise(t.amount);
//         }
//       }
//       return acc;
//     };
//     const dsTender = tenderPaise(
//       directSalesAll.map((d) => ({
//         id: d.id,
//         paymentMode: d.paymentMode,
//         amount: d.totalAmount,
//       })),
//       dsSplits,
//     );
//     const reissueTender = tenderPaise(
//       reissueAll.map((t) => ({
//         id: t.id,
//         paymentMode: t.paymentMode,
//         amount: t.finalAmount,
//       })),
//       reissueSplits,
//     );
//     const sumPaise = (m: Record<string, number>) =>
//       Object.values(m).reduce((a, b) => a + b, 0);
//     const tenderOut = (m: Record<string, number>) => ({
//       CASH: money(m.CASH ?? 0),
//       CARD: money(m.CARD ?? 0),
//       UPI: money(m.UPI ?? 0),
//     });

//     // Rows shown in the two detail lists (newest first, capped).
//     const dsList = directSalesAll.slice(0, SIDE_LIST_CAP);
//     const reissueList = reissueAll.slice(0, SIDE_LIST_CAP);
//     const dsItems = dsList.length
//       ? await DirectSaleItem.findAll({
//           where: { directSaleId: dsList.map((d) => d.id) },
//         })
//       : [];
//     const itemsBySale = new Map<string, { name: string; qty: number }[]>();
//     for (const it of dsItems) {
//       const list = itemsBySale.get(it.directSaleId) ?? [];
//       list.push({ name: it.itemName, qty: it.qty });
//       itemsBySale.set(it.directSaleId, list);
//     }
//     const reissueRecords = reissueList.length
//       ? await CardReissue.findAll({
//           where: {
//             tenantId: creator.tenantId,
//             feeTransactionId: reissueList.map((t) => t.id),
//           },
//         })
//       : [];
//     const reissueByFee = new Map(
//       reissueRecords.map((r) => [r.feeTransactionId as string, r]),
//     );
//     const sideCustomerIds = [
//       ...new Set(reissueRecords.map((r) => r.customerId).filter(Boolean)),
//     ] as string[];
//     const sideCustomers = sideCustomerIds.length
//       ? await Customer.findAll({
//           where: { id: sideCustomerIds, tenantId: creator.tenantId },
//         })
//       : [];
//     const sideCustomerName = new Map(sideCustomers.map((c) => [c.id, c.name]));
//     const sideUserIds = [
//       ...new Set(
//         [
//           ...dsList.map((d) => d.cashierId),
//           ...reissueList.map((t) => t.cashierId),
//         ].filter(Boolean),
//       ),
//     ] as string[];
//     const sideUsers = sideUserIds.length
//       ? await User.findAll({ where: { id: sideUserIds } })
//       : [];
//     const sideUserName = new Map(sideUsers.map((u) => [u.id, u.name]));
//     const sideLocIds = [
//       ...new Set(
//         [...dsList, ...reissueList].map((r) => r.locationId).filter(Boolean),
//       ),
//     ] as string[];
//     const sideLocs = await Promise.all(
//       sideLocIds.map((id) =>
//         locationRepository.findByIdForTenant(creator.tenantId, id),
//       ),
//     );
//     const sideLocName = new Map(
//       sideLocs.filter(Boolean).map((l) => [l!.id, l!.name]),
//     );

//     const directSaleBlock = {
//       total: money(sumPaise(dsTender)),
//       count: directSalesAll.length,
//       byTender: tenderOut(dsTender),
//       sales: dsList.map((d) => ({
//         id: d.id,
//         createdAt: d.createdAt,
//         receiptNumber: d.receiptNumber,
//         amount: d.totalAmount,
//         paymentMode: d.paymentMode,
//         // set when the mode was corrected afterwards
//         originalPaymentMode:
//           (d as any).originalPaymentMode &&
//           (d as any).originalPaymentMode !== d.paymentMode
//             ? (d as any).originalPaymentMode
//             : null,
//         splits: dsSplits.get(d.id) ?? [],
//         items: itemsBySale.get(d.id) ?? [],
//         cashierName: d.cashierId
//           ? (sideUserName.get(d.cashierId) ?? "Unknown")
//           : "System",
//         locationName: sideLocName.get(d.locationId) ?? "—",
//       })),
//       listCapped: directSalesAll.length > SIDE_LIST_CAP,
//     };
//     const reissueBlock = {
//       total: money(sumPaise(reissueTender)),
//       count: reissueAll.length,
//       byTender: tenderOut(reissueTender),
//       fees: reissueList.map((t) => {
//         const rec = reissueByFee.get(t.id);
//         return {
//           id: t.id,
//           createdAt: t.createdAt,
//           amount: t.finalAmount,
//           paymentMode: t.paymentMode,
//           splits: reissueSplits.get(t.id) ?? [],
//           reason: rec?.reason ?? null,
//           customerName: rec
//             ? (sideCustomerName.get(rec.customerId) ?? "—")
//             : "—",
//           cashierName: t.cashierId
//             ? (sideUserName.get(t.cashierId) ?? "Unknown")
//             : "System",
//           locationName: sideLocName.get(t.locationId) ?? "—",
//           isReversed: !!(t as any).isReversed,
//         };
//       }),
//       listCapped: reissueAll.length > SIDE_LIST_CAP,
//     };

//     // Everything that came in: card recharges (+ app) + party + direct sales
//     // + card replacement fees. This is the number that should equal the EOD
//     // "Gross collection" and the cashier's shift total.
//     const overallTender = emptyTender();
//     for (const m of ["CASH", "CARD", "UPI"]) {
//       overallTender[m] =
//         toPaise(byTender[m]) +
//         toPaise(
//           party?.byTender[m.toLowerCase() as "cash" | "card" | "upi"] ?? 0,
//         ) +
//         (dsTender[m] ?? 0) +
//         (reissueTender[m] ?? 0);
//     }

//     return {
//       // NEW - direct sales + card replacement fees + the true overall total.
//       // Separate keys, so nothing that already reads this response changes.
//       directSale: directSaleBlock,
//       reissue: reissueBlock,
//       overall: {
//         total: money(sumPaise(overallTender)),
//         count:
//           transactionCount +
//           (party?.count ?? 0) +
//           directSalesAll.length +
//           reissueAll.length,
//         byTender: tenderOut(overallTender),
//       },
//       // NEW - app / online payments, already counted inside summary.
//       online: {
//         total: onlineTotal.toFixed(2),
//         count: onlineAll.length,
//         byTender: {
//           CASH: onlineByTender.CASH.toFixed(2),
//           CARD: onlineByTender.CARD.toFixed(2),
//           UPI: onlineByTender.UPI.toFixed(2),
//         },
//         payments: onlinePayments,
//         listCapped: onlineAll.length > ONLINE_LIST_CAP,
//       },
//       party: {
//         total: partyTotal.toFixed(2),
//         count: party?.count ?? 0,
//         byTender: {
//           CASH: (party?.byTender.cash ?? 0).toFixed(2),
//           CARD: (party?.byTender.card ?? 0).toFixed(2),
//           UPI: (party?.byTender.upi ?? 0).toFixed(2),
//         },
//         reversedTotal: (party?.reversedTotal ?? 0).toFixed(2),
//         reversedCount: party?.reversedCount ?? 0,
//         // every payment in the range, newest last; voided ones flagged
//         payments: party?.rows ?? [],
//         // card money + party money, per mode and overall
//         grandTotal: (totalCollected + partyTotal).toFixed(2),
//         grandByTender: {
//           CASH: (byTender.CASH + (party?.byTender.cash ?? 0)).toFixed(2),
//           CARD: (byTender.CARD + (party?.byTender.card ?? 0)).toFixed(2),
//           UPI: (byTender.UPI + (party?.byTender.upi ?? 0)).toFixed(2),
//         },
//       },
//       summary: {
//         totalCollected: totalCollected.toFixed(2),
//         transactionCount,
//         averageTransaction:
//           transactionCount > 0
//             ? (totalCollected / transactionCount).toFixed(2)
//             : "0.00",
//         byTender: {
//           CASH: byTender.CASH.toFixed(2),
//           CARD: byTender.CARD.toFixed(2),
//           UPI: byTender.UPI.toFixed(2),
//         },
//         reversedCount,
//       },
//       transactions: detailedRows,
//       pagination: { page, pageSize, total },
//     };
//   }

//   async getLostCardReport(creator: CreatorContext, query: LostCardReportQuery) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );

//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 50;

//     const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
//     if (locationFilter) where.locationId = locationFilter;
//     if (query.reason) where.reason = query.reason;

//     const [rows, total] = await Promise.all([
//       cardReissueRepository.findForReport(
//         creator.tenantId,
//         where,
//         pageSize,
//         (page - 1) * pageSize,
//       ),
//       cardReissueRepository.countForReport(creator.tenantId, where),
//     ]);

//     const staffIds = [...new Set(rows.map((r) => r.reissuedBy))];
//     const customerIds = [...new Set(rows.map((r) => r.customerId))];
//     const [staff, customers] = await Promise.all([
//       staffIds.length
//         ? User.findAll({ where: { id: staffIds } })
//         : Promise.resolve([]),
//       customerIds.length
//         ? Customer.findAll({ where: { id: customerIds } })
//         : Promise.resolve([]),
//     ]);
//     const staffMap = new Map(staff.map((u) => [u.id, u.name]));
//     const customerMap = new Map(
//       customers.map((c) => [c.id, { name: c.name, phone: c.phone }]),
//     );

//     const locationIds = [...new Set(rows.map((r) => r.locationId))];
//     const locations = await Promise.all(
//       locationIds.map((id) =>
//         locationRepository.findByIdForTenant(creator.tenantId, id),
//       ),
//     );
//     const locationMap = new Map(
//       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
//     );

//     const feeTransactionIds = rows
//       .map((r) => r.feeTransactionId)
//       .filter(Boolean) as string[];
//     const feeTransactions = feeTransactionIds.length
//       ? await Promise.all(
//           feeTransactionIds.map((id) =>
//             walletTransactionRepository.findByIdForTenant(creator.tenantId, id),
//           ),
//         )
//       : [];
//     const feeTxMap = new Map(
//       feeTransactions.filter(Boolean).map((t) => [t!.id, t!]),
//     );

//     const detailedRows = await Promise.all(
//       rows.map(async (r) => {
//         const feeTx = r.feeTransactionId
//           ? feeTxMap.get(r.feeTransactionId)
//           : null;
//         const splits =
//           feeTx?.paymentMode === "MIXED"
//             ? await paymentSplitRepository.findByTransaction(
//                 creator.tenantId,
//                 feeTx.id,
//               )
//             : [];
//         return {
//           id: r.id,
//           createdAt: r.createdAt,
//           oldCardRfid: (r as any).oldCard?.rfidUid ?? "—",
//           newCardRfid: (r as any).newCard?.rfidUid ?? "—",
//           customerName: customerMap.get(r.customerId)?.name ?? "Unknown",
//           customerPhone: customerMap.get(r.customerId)?.phone ?? "—",
//           locationName: locationMap.get(r.locationId) ?? "—",
//           reissuedByName: staffMap.get(r.reissuedBy) ?? "Unknown",
//           reason: r.reason,
//           remarks: r.remarks,
//           feeAmount: feeTx?.finalAmount ?? "0.00",
//           feePaymentMode: feeTx?.paymentMode ?? null,
//           feeSplits: splits.map((s) => ({
//             paymentMode: s.paymentMode,
//             amount: s.amount,
//           })),
//           mainBalanceCarried: r.mainBalanceCarried,
//           bonusBalanceCarried: r.bonusBalanceCarried,
//           ticketBalanceCarried: r.ticketBalanceCarried,
//         };
//       }),
//     );

//     const allMatching = await cardReissueRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );
//     let totalFees = 0;
//     let totalBalanceProtected = 0;
//     const byReason: Record<string, number> = {
//       lost: 0,
//       damaged: 0,
//       stolen: 0,
//       other: 0,
//     };

//     for (const r of allMatching) {
//       byReason[r.reason] = (byReason[r.reason] ?? 0) + 1;
//       totalBalanceProtected +=
//         parseFloat(r.mainBalanceCarried) + parseFloat(r.bonusBalanceCarried);
//       if (r.feeTransactionId) {
//         const tx = await walletTransactionRepository.findByIdForTenant(
//           creator.tenantId,
//           r.feeTransactionId,
//         );
//         if (tx) totalFees += parseFloat(tx.finalAmount);
//       }
//     }

//     const totalReissues = allMatching.length;

//     return {
//       summary: {
//         totalReissues,
//         totalFeesCollected: totalFees.toFixed(2),
//         averageFee:
//           totalReissues > 0 ? (totalFees / totalReissues).toFixed(2) : "0.00",
//         totalBalanceProtected: totalBalanceProtected.toFixed(2),
//         byReason,
//       },
//       reissues: detailedRows,
//       pagination: { page, pageSize, total },
//     };
//   }

//   // NEW - Customer Activity / Balance Report. Grouped BY CUSTOMER (not
//   // by transaction), across ALL their transactions in the range,
//   // regardless of which card was used - a reissue mid-day shouldn't
//   // split a customer's day into two invisible halves. Pagination
//   // happens AFTER grouping, since the unit here is "a customer," not
//   // "a row."
//   // async getCustomerActivityReport(
//   //   creator: CreatorContext,
//   //   query: CustomerActivityReportQuery,
//   // ) {
//   //   const locationFilter = this.resolveLocationFilter(
//   //     creator,
//   //     query.locationId,
//   //   );
//   //   const startDate = new Date(`${query.startDate}T00:00:00`);
//   //   const endDate = new Date(`${query.endDate}T23:59:59`);
//   //   const page = query.page ?? 1;
//   //   const pageSize = query.pageSize ?? 25;

//   //   const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
//   //   if (locationFilter) where.locationId = locationFilter;

//   //   const emptyResult = {
//   //     summary: {
//   //       totalCustomers: 0,
//   //       totalRecharged: "0.00",
//   //       totalSpent: "0.00",
//   //       totalReversed: "0.00",
//   //       totalReissueFees: "0.00",
//   //     },
//   //     customers: [] as any[],
//   //     pagination: { page, pageSize, total: 0 },
//   //   };

//   //   const allTxs = await walletTransactionRepository.findAllForReport(
//   //     creator.tenantId,
//   //     where,
//   //   );
//   //   if (allTxs.length === 0) return emptyResult;

//   //   const cardIds = [...new Set(allTxs.map((t) => t.cardId))];
//   //   const cards = await Card.findAll({ where: { id: cardIds } });
//   //   const cardMap = new Map(cards.map((c) => [c.id, c]));

//   //   const customerIds = [
//   //     ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
//   //   ] as string[];
//   //   let matchedCustomers = customerIds.length
//   //     ? await Customer.findAll({ where: { id: customerIds } })
//   //     : [];
//   //   if (query.search) {
//   //     const term = query.search.toLowerCase();
//   //     matchedCustomers = matchedCustomers.filter(
//   //       (c) =>
//   //         (c.name ?? "").toLowerCase().includes(term) ||
//   //         (c.phone ?? "").includes(term),
//   //     );
//   //   }
//   //   const allowedCustomerIds = new Set(matchedCustomers.map((c) => c.id));
//   //   const customerMap = new Map(matchedCustomers.map((c) => [c.id, c]));
//   //   if (allowedCustomerIds.size === 0) return emptyResult;

//   //   const staffIds = [
//   //     ...new Set(allTxs.map((t) => t.cashierId).filter(Boolean)),
//   //   ] as string[];
//   //   const reversedByIds = [
//   //     ...new Set(allTxs.map((t) => (t as any).reversedBy).filter(Boolean)),
//   //   ] as string[];
//   //   const allUserIds = [...new Set([...staffIds, ...reversedByIds])];
//   //   const users = allUserIds.length
//   //     ? await User.findAll({ where: { id: allUserIds } })
//   //     : [];
//   //   const userMap = new Map(users.map((u) => [u.id, u.name]));

//   //   const groups = new Map<string, any>();
//   //   for (const t of allTxs) {
//   //     const card = cardMap.get(t.cardId);
//   //     if (!card || !card.customerId || !allowedCustomerIds.has(card.customerId))
//   //       continue;

//   //     if (!groups.has(card.customerId)) {
//   //       groups.set(card.customerId, {
//   //         customerId: card.customerId,
//   //         totalRecharged: 0,
//   //         totalSpent: 0,
//   //         totalReversed: 0,
//   //         totalReissueFees: 0,
//   //         ticketsWon: 0,
//   //         ticketsDeposited: 0,
//   //         transactionCount: 0,
//   //         lastActivityAt: t.createdAt,
//   //         cardsTouched: new Set<string>(),
//   //         rawTxs: [] as any[],
//   //       });
//   //     }
//   //     const g = groups.get(card.customerId);
//   //     g.transactionCount += 1;
//   //     g.cardsTouched.add(card.id);
//   //     if (new Date(t.createdAt) > new Date(g.lastActivityAt))
//   //       g.lastActivityAt = t.createdAt;

//   //     const finalAmount = parseFloat(t.finalAmount || "0");
//   //     if (t.type === "recharge") g.totalRecharged += finalAmount;
//   //     else if (t.type === "deduct") g.totalSpent += finalAmount;
//   //     else if (t.type === "reversal") g.totalReversed += finalAmount;
//   //     else if (t.type === "reissue_fee") g.totalReissueFees += finalAmount;
//   //     else if (t.type === "ticket_credit") g.ticketsWon += t.amountTickets || 0;
//   //     else if (t.type === "ticket_deposit")
//   //       g.ticketsDeposited += t.amountTickets || 0;

//   //     g.rawTxs.push(t);
//   //   }

//   //   let summaryRecharged = 0,
//   //     summarySpent = 0,
//   //     summaryReversed = 0,
//   //     summaryReissueFees = 0;
//   //   for (const g of groups.values()) {
//   //     summaryRecharged += g.totalRecharged;
//   //     summarySpent += g.totalSpent;
//   //     summaryReversed += g.totalReversed;
//   //     summaryReissueFees += g.totalReissueFees;
//   //   }

//   //   const allGroups = [...groups.values()].sort(
//   //     (a, b) =>
//   //       new Date(b.lastActivityAt).getTime() -
//   //       new Date(a.lastActivityAt).getTime(),
//   //   );
//   //   const total = allGroups.length;
//   //   const pageGroups = allGroups.slice((page - 1) * pageSize, page * pageSize);

//   //   // Splits/reversal detail only enriched for the CURRENT PAGE's
//   //   // transactions - doing this for every customer in the whole date
//   //   // range upfront would be wasteful for a busy day.
//   //   const customers = await Promise.all(
//   //     pageGroups.map(async (g) => {
//   //       const customer = customerMap.get(g.customerId);
//   //       const cardsTouched = [...g.cardsTouched]
//   //         .map((id) => cardMap.get(id))
//   //         .filter(Boolean) as any[];
//   //       const activeCard =
//   //         cardsTouched.find((c) => c.status === "active") ??
//   //         cardsTouched[cardsTouched.length - 1];

//   //       const sortedRaw = [...g.rawTxs].sort(
//   //         (a: any, b: any) =>
//   //           new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
//   //       );

//   //       const transactions = await Promise.all(
//   //         sortedRaw.map(async (t: any) => {
//   //           const card = cardMap.get(t.cardId);
//   //           const splits =
//   //             t.paymentMode === "MIXED"
//   //               ? await paymentSplitRepository.findByTransaction(
//   //                   creator.tenantId,
//   //                   t.id,
//   //                 )
//   //               : [];
//   //           return {
//   //             id: t.id,
//   //             createdAt: t.createdAt,
//   //             type: t.type,
//   //             cardRfid: card?.rfidUid ?? "—",
//   //             finalAmount: t.finalAmount,
//   //             amountMain: t.amountMain,
//   //             amountBonus: t.amountBonus,
//   //             amountTickets: t.amountTickets,
//   //             paymentMode: t.paymentMode,
//   //             splits: splits.map((s) => ({
//   //               paymentMode: s.paymentMode,
//   //               amount: s.amount,
//   //             })),
//   //             isReversed: t.isReversed,
//   //             cashierName: t.cashierId
//   //               ? (userMap.get(t.cashierId) ?? "Unknown")
//   //               : "System",
//   //             reversal: t.isReversed
//   //               ? {
//   //                   reason: t.reversalReason,
//   //                   remarks: t.reversalRemarks,
//   //                   reversedAt: t.reversedAt,
//   //                   reversedByName: t.reversedBy
//   //                     ? (userMap.get(t.reversedBy) ?? "Unknown")
//   //                     : null,
//   //                 }
//   //               : null,
//   //           };
//   //         }),
//   //       );

//   //       return {
//   //         customerId: g.customerId,
//   //         customerName: customer?.name ?? "Unknown",
//   //         customerPhone: customer?.phone ?? "—",
//   //         cardRfid: activeCard?.rfidUid ?? "—",
//   //         cardStatus: activeCard?.status ?? "unassigned",
//   //         currentMainBalance: activeCard?.mainBalance ?? "0.00",
//   //         currentBonusBalance: activeCard?.bonusBalance ?? "0.00",
//   //         currentTicketBalance: activeCard?.ticketBalance ?? 0,
//   //         totalRecharged: g.totalRecharged.toFixed(2),
//   //         totalSpent: g.totalSpent.toFixed(2),
//   //         totalReversed: g.totalReversed.toFixed(2),
//   //         totalReissueFees: g.totalReissueFees.toFixed(2),
//   //         ticketsWon: g.ticketsWon,
//   //         ticketsDeposited: g.ticketsDeposited,
//   //         transactionCount: g.transactionCount,
//   //         lastActivityAt: g.lastActivityAt,
//   //         multipleCardsUsed: cardsTouched.length > 1,
//   //         transactions,
//   //       };
//   //     }),
//   //   );

//   //   return {
//   //     summary: {
//   //       totalCustomers: total,
//   //       totalRecharged: summaryRecharged.toFixed(2),
//   //       totalSpent: summarySpent.toFixed(2),
//   //       totalReversed: summaryReversed.toFixed(2),
//   //       totalReissueFees: summaryReissueFees.toFixed(2),
//   //     },
//   //     customers,
//   //     pagination: { page, pageSize, total },
//   //   };
//   // }
//   async getCustomerActivityReport(
//     creator: CreatorContext,
//     query: CustomerActivityReportQuery,
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );
//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 25;

//     const emptyResult = {
//       summary: {
//         totalCustomers: 0,
//         totalRecharged: "0.00",
//         totalSpent: "0.00",
//         totalReversed: "0.00",
//         totalReissueFees: "0.00",
//       },
//       customers: [] as any[],
//       pagination: { page, pageSize, total: 0 },
//     };

//     // Tap-to-filter. A tapped RFID resolves to exactly one customer,
//     // bypassing the fuzzy name/phone search entirely - a wrong card
//     // scanned or a card with no customer both surface as an explicit
//     // tapError, rather than silently falling back to "show everyone,"
//     // which would be a confusing failure mode right at a cashier
//     // counter.
//     let tapFilterCustomerId: string | undefined;
//     if (query.rfidUid) {
//       const tappedCard = await Card.findOne({
//         where: { tenantId: creator.tenantId, rfidUid: query.rfidUid },
//       });
//       if (!tappedCard || !tappedCard.customerId) {
//         return {
//           ...emptyResult,
//           tapError: !tappedCard
//             ? "No card registered with this RFID"
//             : "This card isn't linked to a customer yet",
//         };
//       }
//       tapFilterCustomerId = tappedCard.customerId;
//     }

//     const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
//     if (locationFilter) where.locationId = locationFilter;

//     const allTxs = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );
//     if (allTxs.length === 0) return emptyResult;

//     const cardIds = [...new Set(allTxs.map((t) => t.cardId))];
//     const cards = await Card.findAll({ where: { id: cardIds } });
//     const cardMap = new Map(cards.map((c) => [c.id, c]));

//     // NEW - device batch-lookup, same pattern getTransactionHistory()
//     // already uses in card.service.ts. Without this, every play row
//     // shows a generic "Play / Deduction" label with no way to tell
//     // which physical machine it happened on.
//     const deviceIds = [
//       ...new Set(allTxs.map((t: any) => t.deviceId).filter(Boolean)),
//     ] as string[];
//     const devices = deviceIds.length
//       ? await Device.findAll({
//           where: { id: deviceIds },
//           attributes: ["id", "name", "machineNo"],
//         })
//       : [];
//     const deviceMap = new Map(devices.map((d) => [d.id, d]));

//     const customerIds = [
//       ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
//     ] as string[];
//     let matchedCustomers = customerIds.length
//       ? await Customer.findAll({ where: { id: customerIds } })
//       : [];

//     // Tap-filter takes priority over the text search box. If both are
//     // somehow present in one request, the tap wins - it's the more
//     // precise, deliberate action.
//     if (tapFilterCustomerId) {
//       matchedCustomers = matchedCustomers.filter(
//         (c) => c.id === tapFilterCustomerId,
//       );
//     } else if (query.search) {
//       const term = query.search.toLowerCase();
//       matchedCustomers = matchedCustomers.filter(
//         (c) =>
//           (c.name ?? "").toLowerCase().includes(term) ||
//           (c.phone ?? "").includes(term),
//       );
//     }
//     const allowedCustomerIds = new Set(matchedCustomers.map((c) => c.id));
//     const customerMap = new Map(matchedCustomers.map((c) => [c.id, c]));
//     if (allowedCustomerIds.size === 0) {
//       // A tap that resolved to a real customer with no transactions in
//       // this date range deserves a different message than a generic
//       // "no results" - the customer exists, they just didn't transact
//       // within the selected range.
//       if (tapFilterCustomerId) {
//         return {
//           ...emptyResult,
//           tapError: "No activity for this customer in the selected date range",
//         };
//       }
//       return emptyResult;
//     }

//     const staffIds = [
//       ...new Set(allTxs.map((t) => t.cashierId).filter(Boolean)),
//     ] as string[];
//     const reversedByIds = [
//       ...new Set(allTxs.map((t) => (t as any).reversedBy).filter(Boolean)),
//     ] as string[];
//     const allUserIds = [...new Set([...staffIds, ...reversedByIds])];
//     const users = allUserIds.length
//       ? await User.findAll({ where: { id: allUserIds } })
//       : [];
//     const userMap = new Map(users.map((u) => [u.id, u.name]));

//     const groups = new Map<string, any>();
//     for (const t of allTxs) {
//       const card = cardMap.get(t.cardId);
//       if (!card || !card.customerId || !allowedCustomerIds.has(card.customerId))
//         continue;

//       if (!groups.has(card.customerId)) {
//         groups.set(card.customerId, {
//           customerId: card.customerId,
//           totalRecharged: 0,
//           totalSpent: 0,
//           totalReversed: 0,
//           totalReissueFees: 0,
//           ticketsWon: 0,
//           ticketsDeposited: 0,
//           transactionCount: 0,
//           lastActivityAt: t.createdAt,
//           cardsTouched: new Set<string>(),
//           rawTxs: [] as any[],
//         });
//       }
//       const g = groups.get(card.customerId);
//       g.transactionCount += 1;
//       g.cardsTouched.add(card.id);
//       if (new Date(t.createdAt) > new Date(g.lastActivityAt))
//         g.lastActivityAt = t.createdAt;

//       const finalAmount = parseFloat(t.finalAmount || "0");
//       if (t.type === "recharge") g.totalRecharged += finalAmount;
//       else if (t.type === "deduct") g.totalSpent += finalAmount;
//       else if (t.type === "reversal") g.totalReversed += finalAmount;
//       else if (t.type === "reissue_fee") g.totalReissueFees += finalAmount;
//       else if (t.type === "ticket_credit") g.ticketsWon += t.amountTickets || 0;
//       else if (t.type === "ticket_deposit")
//         g.ticketsDeposited += t.amountTickets || 0;

//       g.rawTxs.push(t);
//     }

//     let summaryRecharged = 0,
//       summarySpent = 0,
//       summaryReversed = 0,
//       summaryReissueFees = 0;
//     for (const g of groups.values()) {
//       summaryRecharged += g.totalRecharged;
//       summarySpent += g.totalSpent;
//       summaryReversed += g.totalReversed;
//       summaryReissueFees += g.totalReissueFees;
//     }

//     const allGroups = [...groups.values()].sort(
//       (a, b) =>
//         new Date(b.lastActivityAt).getTime() -
//         new Date(a.lastActivityAt).getTime(),
//     );
//     const total = allGroups.length;
//     const pageGroups = allGroups.slice((page - 1) * pageSize, page * pageSize);

//     // Splits/reversal detail only enriched for the CURRENT PAGE's
//     // transactions - doing this for every customer in the whole date
//     // range upfront would be wasteful for a busy day.
//     const customers = await Promise.all(
//       pageGroups.map(async (g) => {
//         const customer = customerMap.get(g.customerId);
//         const cardsTouched = [...g.cardsTouched]
//           .map((id) => cardMap.get(id))
//           .filter(Boolean) as any[];
//         const activeCard =
//           cardsTouched.find((c) => c.status === "active") ??
//           cardsTouched[cardsTouched.length - 1];

//         const sortedRaw = [...g.rawTxs].sort(
//           (a: any, b: any) =>
//             new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
//         );

//         const transactions = await Promise.all(
//           sortedRaw.map(async (t: any) => {
//             const card = cardMap.get(t.cardId);
//             const splits =
//               t.paymentMode === "MIXED"
//                 ? await paymentSplitRepository.findByTransaction(
//                     creator.tenantId,
//                     t.id,
//                   )
//                 : [];
//             return {
//               id: t.id,
//               createdAt: t.createdAt,
//               type: t.type,
//               cardRfid: card?.rfidUid ?? "—",
//               finalAmount: t.finalAmount,
//               amountMain: t.amountMain,
//               amountBonus: t.amountBonus,
//               amountTickets: t.amountTickets,
//               paymentMode: t.paymentMode,
//               // NEW - which physical machine this play happened on,
//               // so the frontend can show the actual game name instead
//               // of a generic "Play / Deduction" label.
//               deviceName: t.deviceId
//                 ? (deviceMap.get(t.deviceId)?.name ?? "Unknown device")
//                 : null,
//               machineNo: t.deviceId
//                 ? (deviceMap.get(t.deviceId)?.machineNo ?? null)
//                 : null,
//               splits: splits.map((s) => ({
//                 paymentMode: s.paymentMode,
//                 amount: s.amount,
//               })),
//               isReversed: t.isReversed,
//               cashierName: t.cashierId
//                 ? (userMap.get(t.cashierId) ?? "Unknown")
//                 : "System",
//               reversal: t.isReversed
//                 ? {
//                     reason: t.reversalReason,
//                     remarks: t.reversalRemarks,
//                     reversedAt: t.reversedAt,
//                     reversedByName: t.reversedBy
//                       ? (userMap.get(t.reversedBy) ?? "Unknown")
//                       : null,
//                   }
//                 : null,
//             };
//           }),
//         );

//         return {
//           customerId: g.customerId,
//           customerName: customer?.name ?? "Unknown",
//           customerPhone: customer?.phone ?? "—",
//           cardRfid: activeCard?.rfidUid ?? "—",
//           cardStatus: activeCard?.status ?? "unassigned",
//           currentMainBalance: activeCard?.mainBalance ?? "0.00",
//           currentBonusBalance: activeCard?.bonusBalance ?? "0.00",
//           currentTicketBalance: activeCard?.ticketBalance ?? 0,
//           totalRecharged: g.totalRecharged.toFixed(2),
//           totalSpent: g.totalSpent.toFixed(2),
//           totalReversed: g.totalReversed.toFixed(2),
//           totalReissueFees: g.totalReissueFees.toFixed(2),
//           ticketsWon: g.ticketsWon,
//           ticketsDeposited: g.ticketsDeposited,
//           transactionCount: g.transactionCount,
//           lastActivityAt: g.lastActivityAt,
//           multipleCardsUsed: cardsTouched.length > 1,
//           transactions,
//         };
//       }),
//     );

//     return {
//       summary: {
//         totalCustomers: total,
//         totalRecharged: summaryRecharged.toFixed(2),
//         totalSpent: summarySpent.toFixed(2),
//         totalReversed: summaryReversed.toFixed(2),
//         totalReissueFees: summaryReissueFees.toFixed(2),
//       },
//       customers,
//       pagination: { page, pageSize, total },
//     };
//   }
//   // NEW - Customer Package Report. Full matching set fetched, then
//   // filtered/paginated in JS (same tradeoff already accepted elsewhere
//   // in this service) - simpler and correct when a package-type filter
//   // is applied, since that field lives on the associated Package row,
//   // not on customer_packages itself.
//   async getCustomerPackageReport(
//     creator: CreatorContext,
//     query: CustomerPackageReportQuery,
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );
//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 25;

//     const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
//     if (locationFilter) where.locationId = locationFilter;

//     const allRecords = await customerPackageRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );
//     const filtered = query.packageType
//       ? allRecords.filter((r: any) => r.Package?.type === query.packageType)
//       : allRecords;

//     const total = filtered.length;
//     if (total === 0) {
//       return {
//         summary: {
//           totalAssigned: 0,
//           totalRevenue: "0.00",
//           totalBonusCredited: "0.00",
//           byType: {},
//         },
//         assignments: [],
//         pagination: { page, pageSize, total: 0 },
//       };
//     }

//     const sorted = [...filtered].sort(
//       (a: any, b: any) =>
//         new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
//     );
//     const pageRecords = sorted.slice((page - 1) * pageSize, page * pageSize);

//     const customerIds = [...new Set(pageRecords.map((r: any) => r.customerId))];
//     const cardIds = [
//       ...new Set(pageRecords.map((r: any) => r.cardId).filter(Boolean)),
//     ];
//     const staffIds = [
//       ...new Set(pageRecords.map((r: any) => r.assignedBy).filter(Boolean)),
//     ];
//     const locationIds = [...new Set(pageRecords.map((r: any) => r.locationId))];

//     const [customers, cards, staff, locations] = await Promise.all([
//       customerIds.length
//         ? Customer.findAll({ where: { id: customerIds } })
//         : Promise.resolve([]),
//       cardIds.length
//         ? Card.findAll({ where: { id: cardIds } })
//         : Promise.resolve([]),
//       staffIds.length
//         ? User.findAll({ where: { id: staffIds } })
//         : Promise.resolve([]),
//       Promise.all(
//         locationIds.map((id: string) =>
//           locationRepository.findByIdForTenant(creator.tenantId, id),
//         ),
//       ),
//     ]);
//     const customerMap = new Map(customers.map((c) => [c.id, c]));
//     const cardMap = new Map(cards.map((c) => [c.id, c]));
//     const staffMap = new Map(staff.map((u) => [u.id, u.name]));
//     const locationMap = new Map(
//       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
//     );

//     const assignments = pageRecords.map((r: any) => ({
//       id: r.id,
//       createdAt: r.createdAt,
//       packageName: r.Package?.name ?? "Unknown",
//       packageType: r.Package?.type ?? "other",
//       customerName: customerMap.get(r.customerId)?.name ?? "Unknown",
//       customerPhone: customerMap.get(r.customerId)?.phone ?? "—",
//       cardRfid: r.cardId ? (cardMap.get(r.cardId)?.rfidUid ?? "—") : "—",
//       locationName: locationMap.get(r.locationId) ?? "—",
//       assignedByName: r.assignedBy
//         ? (staffMap.get(r.assignedBy) ?? "Unknown")
//         : "System",
//       amountPaid: r.amountPaid,
//       bonusCredited: r.bonusCredited,
//       guestCount: r.guestCount,
//       durationHours: r.durationHours,
//       expiresAt: r.expiresAt,
//       status: r.status,
//     }));

//     let totalRevenue = 0,
//       totalBonus = 0;
//     const byType: Record<string, { count: number; revenue: number }> = {};
//     for (const r of filtered as any[]) {
//       totalRevenue += parseFloat(r.amountPaid || "0");
//       totalBonus += parseFloat(r.bonusCredited || "0");
//       const type = r.Package?.type ?? "other";
//       if (!byType[type]) byType[type] = { count: 0, revenue: 0 };
//       byType[type].count += 1;
//       byType[type].revenue += parseFloat(r.amountPaid || "0");
//     }
//     const byTypeFormatted = Object.fromEntries(
//       Object.entries(byType).map(([k, v]) => [
//         k,
//         { count: v.count, revenue: v.revenue.toFixed(2) },
//       ]),
//     );

//     return {
//       summary: {
//         totalAssigned: total,
//         totalRevenue: totalRevenue.toFixed(2),
//         totalBonusCredited: totalBonus.toFixed(2),
//         byType: byTypeFormatted,
//       },
//       assignments,
//       pagination: { page, pageSize, total },
//     };
//   }

//   // NEW - shows the full ticket story in one place: tickets credited
//   // (won on the machines, tap-to-add) AND tickets redeemed (spent at
//   // the prize counter). For every redeem row, resolves referenceId
//   // ("redemption-{id}") back to the real RedemptionItem rows, the
//   // same "follow the reference back to a real row" technique
//   // getLostCardReport already uses for feeTransactionId - so this
//   // shows the ACTUAL prizes given out, not just a ticket count.
//   async getTokenRedeemReport(
//     creator: CreatorContext,
//     query: TokenRedeemReportQuery,
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );

//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 50;

//     const where: any = {
//       type:
//         query.direction === "credit"
//           ? "ticket_credit"
//           : query.direction === "redeem"
//             ? "ticket_redeem"
//             : { [Op.in]: ["ticket_credit", "ticket_redeem"] },
//       createdAt: { [Op.between]: [startDate, endDate] },
//     };
//     if (locationFilter) where.locationId = locationFilter;

//     const [rows, total] = await Promise.all([
//       walletTransactionRepository.findForReport(
//         creator.tenantId,
//         where,
//         pageSize,
//         (page - 1) * pageSize,
//       ),
//       walletTransactionRepository.countForReport(creator.tenantId, where),
//     ]);

//     const cardIds = [...new Set(rows.map((r) => r.cardId))];
//     const cards = cardIds.length
//       ? await Card.findAll({ where: { id: cardIds } })
//       : [];
//     const cardMap = new Map(cards.map((c) => [c.id, c]));

//     const customerIds = [
//       ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
//     ] as string[];
//     const customers = customerIds.length
//       ? await Customer.findAll({ where: { id: customerIds } })
//       : [];
//     const customerMap = new Map(customers.map((c) => [c.id, c]));

//     const locationIds = [...new Set(rows.map((r) => r.locationId))];
//     const locations = await Promise.all(
//       locationIds.map((id) =>
//         locationRepository.findByIdForTenant(creator.tenantId, id),
//       ),
//     );
//     const locationMap = new Map(
//       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
//     );

//     const staffIds = [
//       ...new Set(rows.map((r) => r.cashierId).filter(Boolean)),
//     ] as string[];
//     const users = staffIds.length
//       ? await User.findAll({ where: { id: staffIds } })
//       : [];
//     const userMap = new Map(users.map((u) => [u.id, u.name]));

//     const redemptionIds = rows
//       .filter((r) => r.type === "ticket_redeem")
//       .map((r) => r.referenceId.replace("redemption-", ""));
//     const redemptionItems = redemptionIds.length
//       ? await RedemptionItem.findAll({
//           where: { redemptionId: { [Op.in]: redemptionIds } },
//         })
//       : [];
//     const itemsByRedemptionId = new Map<string, any[]>();
//     for (const item of redemptionItems as any[]) {
//       const list = itemsByRedemptionId.get(item.redemptionId) ?? [];
//       list.push(item);
//       itemsByRedemptionId.set(item.redemptionId, list);
//     }

//     const detailedRows = rows.map((r) => {
//       const card = cardMap.get(r.cardId);
//       const customer = card?.customerId
//         ? customerMap.get(card.customerId)
//         : null;
//       const redemptionId =
//         r.type === "ticket_redeem"
//           ? r.referenceId.replace("redemption-", "")
//           : null;
//       const prizes = redemptionId
//         ? (itemsByRedemptionId.get(redemptionId) ?? []).map((i: any) => ({
//             prizeName: i.prizeName,
//             qty: i.qty,
//             ticketCost: i.ticketCost,
//           }))
//         : [];

//       return {
//         id: r.id,
//         createdAt: r.createdAt,
//         type: r.type,
//         amountTickets: r.amountTickets,
//         balanceAfterTickets: r.balanceAfterTickets,
//         customerId: customer?.id ?? null,
//         customerName: customer?.name ?? "—",
//         customerPhone: customer?.phone ?? "—",
//         cardId: card?.id ?? null,
//         rfidUid: card?.rfidUid ?? "—",
//         locationName: locationMap.get(r.locationId) ?? "—",
//         staffName: r.cashierId
//           ? (userMap.get(r.cashierId) ?? "Unknown")
//           : "System",
//         prizes,
//       };
//     });

//     const allMatching = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );
//     const totalCredited = allMatching
//       .filter((r) => r.type === "ticket_credit")
//       .reduce((sum, r) => sum + r.amountTickets, 0);
//     const totalRedeemed = allMatching
//       .filter((r) => r.type === "ticket_redeem")
//       .reduce((sum, r) => sum + r.amountTickets, 0);

//     return {
//       summary: {
//         totalCredited,
//         totalRedeemed,
//         netTickets: totalCredited - totalRedeemed,
//         transactionCount: allMatching.length,
//       },
//       transactions: detailedRows,
//       pagination: { page, pageSize, total },
//     };
//   }

//   // NEW - shows BOTH halves of direct selling in one report: a prize
//   // handed over for cash instead of tickets, and a plain inventory
//   // item sold outright. Summary breaks revenue down by which of the
//   // two it actually came from, since that's what tells a manager
//   // whether this feature is mostly saving lost redemption sales,
//   // mostly moving inventory, or a genuine mix.
//   async getDirectSaleReport(
//     creator: CreatorContext,
//     query: DirectSaleReportQuery,
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );

//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 50;

//     const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
//     if (locationFilter) where.locationId = locationFilter;
//     if (query.paymentMode) where.paymentMode = query.paymentMode;

//     const itemInclude: any = { model: DirectSaleItem };
//     if (query.source === "prize") {
//       itemInclude.where = { prizeId: { [Op.ne]: null } };
//       itemInclude.required = true;
//     } else if (query.source === "inventory") {
//       itemInclude.where = { inventoryItemId: { [Op.ne]: null } };
//       itemInclude.required = true;
//     }

//     const [rows, total] = await Promise.all([
//       // FIXED - same typing gap as the count() call below: distinct
//       // is a valid Sequelize findAll() option at runtime, but this
//       // model's generated FindOptions type doesn't include it either.
//       DirectSale.findAll({
//         where,
//         include: [itemInclude],
//         order: [["createdAt", "DESC"]],
//         limit: pageSize,
//         offset: (page - 1) * pageSize,
//         distinct: true,
//       } as any),
//       // FIXED - distinct/col are valid Sequelize count() options at
//       // runtime, but this model's generated TypeScript typings
//       // (InferAttributes-based) don't include them in the count-
//       // specific options type, causing a compile error. Same "cast
//       // past a typing gap Sequelize itself doesn't fully cover"
//       // pattern already used elsewhere in this codebase.
//       DirectSale.count({
//         where,
//         include: query.source ? [{ ...itemInclude, attributes: [] }] : [],
//         distinct: true,
//         col: "id",
//       } as any),
//     ]);

//     const customerIds = [
//       ...new Set(rows.map((r: any) => r.customerId).filter(Boolean)),
//     ] as string[];
//     const customers = customerIds.length
//       ? await Customer.findAll({ where: { id: customerIds } })
//       : [];
//     const customerMap = new Map(customers.map((c) => [c.id, c]));

//     const cashierIds = [
//       ...new Set(rows.map((r: any) => r.cashierId)),
//     ] as string[];
//     const users = cashierIds.length
//       ? await User.findAll({ where: { id: cashierIds } })
//       : [];
//     const userMap = new Map(users.map((u) => [u.id, u.name]));

//     const locationIds = [...new Set(rows.map((r: any) => r.locationId))];
//     const locations = await Promise.all(
//       locationIds.map((id) =>
//         locationRepository.findByIdForTenant(creator.tenantId, id),
//       ),
//     );
//     const locationMap = new Map(
//       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
//     );

//     const detailedRows = rows.map((r: any) => {
//       const customer = r.customerId ? customerMap.get(r.customerId) : null;
//       const items = (r.DirectSaleItems ?? []).map((i: any) => ({
//         itemName: i.itemName,
//         source: i.prizeId ? "prize" : "inventory",
//         qty: i.qty,
//         unitPrice: i.unitPrice,
//         lineTotal: i.lineTotal,
//       }));
//       return {
//         id: r.id,
//         createdAt: r.createdAt,
//         totalAmount: r.totalAmount,
//         paymentMode: r.paymentMode,
//         // Set only when the mode was corrected after the sale.
//         originalPaymentMode: r.originalPaymentMode ?? null,
//         paymentModeEditedAt: r.paymentModeEditedAt ?? null,
//         paymentModeEditReason: r.paymentModeEditReason ?? null,
//         locationId: r.locationId,
//         receiptNumber: r.receiptNumber,
//         notes: r.notes,
//         customerId: r.customerId,
//         customerName: customer?.name ?? null,
//         customerPhone: customer?.phone ?? null,
//         locationName: locationMap.get(r.locationId) ?? "—",
//         cashierName: userMap.get(r.cashierId) ?? "Unknown",
//         items,
//       };
//     });

//     const allMatching = await DirectSale.findAll({
//       where,
//       include: [
//         query.source
//           ? { model: DirectSaleItem, where: itemInclude.where, required: true }
//           : { model: DirectSaleItem },
//       ],
//     });

//     let prizeRevenue = 0;
//     let inventoryRevenue = 0;
//     for (const sale of allMatching as any[]) {
//       for (const item of sale.DirectSaleItems ?? []) {
//         const lineTotal = parseFloat(item.lineTotal);
//         if (item.prizeId) prizeRevenue += lineTotal;
//         else inventoryRevenue += lineTotal;
//       }
//     }
//     const totalRevenue = allMatching.reduce(
//       (sum, r: any) => sum + parseFloat(r.totalAmount),
//       0,
//     );

//     return {
//       summary: {
//         saleCount: allMatching.length,
//         totalRevenue: totalRevenue.toFixed(2),
//         prizeRevenue: prizeRevenue.toFixed(2),
//         inventoryRevenue: inventoryRevenue.toFixed(2),
//         averageSale:
//           allMatching.length > 0
//             ? (totalRevenue / allMatching.length).toFixed(2)
//             : "0.00",
//       },
//       sales: detailedRows,
//       pagination: { page, pageSize, total },
//     };
//   }
//   // NEW - Card Reversal Report. Every transaction that has EVER been
//   // reversed, filtered by when the reversal itself happened
//   // (reversedAt), not when the original transaction happened - this
//   // is an audit trail of reversal ACTIVITY in the selected range, not
//   // "transactions from this range that later got reversed." Reuses
//   // walletTransactionRepository's generic report helpers, same as
//   // getPaymentReport above.
//   async getCardReversalReport(
//     creator: CreatorContext,
//     query: CardReversalReportQuery,
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );

//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 50;

//     const where: any = {
//       isReversed: true,
//       reversedAt: { [Op.between]: [startDate, endDate] },
//     };
//     if (locationFilter) where.locationId = locationFilter;
//     if (query.reason) where.reversalReason = query.reason;
//     if (query.reversedBy) where.reversedBy = query.reversedBy;

//     const [rows, total] = await Promise.all([
//       walletTransactionRepository.findForReport(
//         creator.tenantId,
//         where,
//         pageSize,
//         (page - 1) * pageSize,
//       ),
//       walletTransactionRepository.countForReport(creator.tenantId, where),
//     ]);

//     const cardIds = [...new Set(rows.map((r) => r.cardId))];
//     const cards = cardIds.length
//       ? await Card.findAll({ where: { id: cardIds } })
//       : [];
//     const cardMap = new Map(cards.map((c) => [c.id, c]));

//     const customerIds = [
//       ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
//     ] as string[];
//     const customers = customerIds.length
//       ? await Customer.findAll({ where: { id: customerIds } })
//       : [];
//     const customerMap = new Map(customers.map((c) => [c.id, c]));

//     const deviceIds = [
//       ...new Set(rows.map((r: any) => r.deviceId).filter(Boolean)),
//     ] as string[];
//     const devices = deviceIds.length
//       ? await Device.findAll({
//           where: { id: deviceIds },
//           attributes: ["id", "name", "machineNo"],
//         })
//       : [];
//     const deviceMap = new Map(devices.map((d) => [d.id, d]));

//     const reversedByIds = [
//       ...new Set(rows.map((r: any) => r.reversedBy).filter(Boolean)),
//     ] as string[];
//     const users = reversedByIds.length
//       ? await User.findAll({ where: { id: reversedByIds } })
//       : [];
//     const userMap = new Map(users.map((u) => [u.id, u.name]));

//     const locationIds = [...new Set(rows.map((r) => r.locationId))];
//     const locations = await Promise.all(
//       locationIds.map((id) =>
//         locationRepository.findByIdForTenant(creator.tenantId, id),
//       ),
//     );
//     const locationMap = new Map(
//       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
//     );

//     const detailedRows = rows.map((r: any) => {
//       const card = cardMap.get(r.cardId);
//       const customer = card?.customerId
//         ? customerMap.get(card.customerId)
//         : null;
//       const device = r.deviceId ? deviceMap.get(r.deviceId) : null;
//       return {
//         id: r.id,
//         originalType: r.type,
//         createdAt: r.createdAt,
//         finalAmount: r.finalAmount,
//         amountMain: r.amountMain,
//         amountBonus: r.amountBonus,
//         amountTickets: r.amountTickets,
//         cardRfid: card?.rfidUid ?? "—",
//         customerName: customer?.name ?? "Unknown",
//         customerPhone: customer?.phone ?? "—",
//         deviceName: device?.name ?? null,
//         machineNo: device?.machineNo ?? null,
//         locationName: locationMap.get(r.locationId) ?? "—",
//         reversalReason: r.reversalReason,
//         reversalRemarks: r.reversalRemarks,
//         reversedAt: r.reversedAt,
//         reversedByName: r.reversedBy
//           ? (userMap.get(r.reversedBy) ?? "Unknown")
//           : "Unknown",
//       };
//     });

//     // Summary reflects the FULL filtered range, same pattern every
//     // other report in this file follows.
//     const allMatching = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );
//     const byReason: Record<string, number> = {
//       wrong_package: 0,
//       cashier_error: 0,
//       customer_changed_mind: 0,
//       duplicate_charge: 0,
//       other: 0,
//     };
//     let totalAmountReversed = 0;
//     const byStaffCount = new Map<string, number>();
//     for (const t of allMatching as any[]) {
//       const reason = t.reversalReason ?? "other";
//       byReason[reason] = (byReason[reason] ?? 0) + 1;
//       totalAmountReversed += parseFloat(t.finalAmount || "0");
//       if (t.reversedBy) {
//         byStaffCount.set(
//           t.reversedBy,
//           (byStaffCount.get(t.reversedBy) ?? 0) + 1,
//         );
//       }
//     }
//     const staffIdsForSummary = [...byStaffCount.keys()];
//     const staffUsers = staffIdsForSummary.length
//       ? await User.findAll({ where: { id: staffIdsForSummary } })
//       : [];
//     const staffNameMap = new Map(staffUsers.map((u) => [u.id, u.name]));
//     const byStaff = [...byStaffCount.entries()]
//       .map(([id, count]) => ({
//         staffId: id,
//         staffName: staffNameMap.get(id) ?? "Unknown",
//         count,
//       }))
//       .sort((a, b) => b.count - a.count);

//     return {
//       summary: {
//         totalReversals: allMatching.length,
//         totalAmountReversed: totalAmountReversed.toFixed(2),
//         byReason,
//         byStaff,
//       },
//       reversals: detailedRows,
//       pagination: { page, pageSize, total },
//     };
//   }
//   // NEW - VIP Customer Report. Every customer currently flagged
//   // isVip: true (set by evaluateVipStatusWithinTransaction whenever a
//   // single recharge crosses the branch's vipThreshold), with their
//   // spending pattern over the selected date range. Location scoping
//   // filters WHICH customers show up (their registered branch), not
//   // which transactions count - a VIP customer's activity across any
//   // branch they've played at still shows in their own row.
//   async getVipCustomerReport(
//     creator: CreatorContext,
//     query: VipCustomerReportQuery,
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );
//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 25;

//     const customerWhere: any = { tenantId: creator.tenantId, isVip: true };
//     if (locationFilter) customerWhere.locationId = { [Op.in]: locationFilter };

//     let vipCustomers = await Customer.findAll({ where: customerWhere });

//     if (query.search) {
//       const term = query.search.toLowerCase();
//       vipCustomers = vipCustomers.filter(
//         (c) =>
//           (c.name ?? "").toLowerCase().includes(term) ||
//           (c.phone ?? "").includes(term),
//       );
//     }

//     const total = vipCustomers.length;
//     if (total === 0) {
//       return {
//         summary: {
//           totalVipCustomers: 0,
//           totalRechargedInRange: "0.00",
//           totalSpentInRange: "0.00",
//         },
//         customers: [],
//         pagination: { page, pageSize, total: 0 },
//       };
//     }

//     const sorted = [...vipCustomers].sort((a, b) =>
//       (a.name ?? "").localeCompare(b.name ?? ""),
//     );
//     const pageCustomers = sorted.slice((page - 1) * pageSize, page * pageSize);
//     const pageCustomerIds = pageCustomers.map((c) => c.id);

//     const cards = await Card.findAll({
//       where: { customerId: { [Op.in]: pageCustomerIds } },
//     });
//     const cardIds = cards.map((c) => c.id);
//     const cardsByCustomer = new Map<string, any[]>();
//     for (const c of cards) {
//       if (!c.customerId) continue;
//       const list = cardsByCustomer.get(c.customerId) ?? [];
//       list.push(c);
//       cardsByCustomer.set(c.customerId, list);
//     }

//     const txWhere: any = {
//       cardId: { [Op.in]: cardIds },
//       createdAt: { [Op.between]: [startDate, endDate] },
//     };
//     const txs = cardIds.length
//       ? await walletTransactionRepository.findAllForReport(
//           creator.tenantId,
//           txWhere,
//         )
//       : [];
//     const txsByCard = new Map<string, any[]>();
//     for (const t of txs) {
//       const list = txsByCard.get(t.cardId) ?? [];
//       list.push(t);
//       txsByCard.set(t.cardId, list);
//     }

//     const locationIds = [
//       ...new Set(pageCustomers.map((c) => c.locationId).filter(Boolean)),
//     ] as string[];
//     const locations = await Promise.all(
//       locationIds.map((id) =>
//         locationRepository.findByIdForTenant(creator.tenantId, id),
//       ),
//     );
//     const locationMap = new Map(
//       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
//     );

//     let summaryRecharged = 0;
//     let summarySpent = 0;

//     const customersResult = pageCustomers
//       .map((c) => {
//         const myCards = cardsByCustomer.get(c.id) ?? [];
//         const activeCard =
//           myCards.find((cc) => cc.status === "active") ??
//           myCards[myCards.length - 1];

//         let recharged = 0;
//         let spent = 0;
//         let lastActivityAt: Date | null = null;
//         for (const card of myCards) {
//           const cardTxs = txsByCard.get(card.id) ?? [];
//           for (const t of cardTxs) {
//             const amt = parseFloat(t.finalAmount || "0");
//             if (t.type === "recharge") recharged += amt;
//             else if (t.type === "deduct") spent += amt;
//             if (
//               !lastActivityAt ||
//               new Date(t.createdAt) > new Date(lastActivityAt)
//             ) {
//               lastActivityAt = t.createdAt;
//             }
//           }
//         }
//         summaryRecharged += recharged;
//         summarySpent += spent;

//         return {
//           customerId: c.id,
//           customerName: c.name,
//           customerPhone: c.phone,
//           locationName: c.locationId
//             ? (locationMap.get(c.locationId) ?? "—")
//             : "—",
//           cardRfid: activeCard?.rfidUid ?? "—",
//           currentMainBalance: activeCard?.mainBalance ?? "0.00",
//           currentBonusBalance: activeCard?.bonusBalance ?? "0.00",
//           currentTicketBalance: activeCard?.ticketBalance ?? 0,
//           totalRechargedInRange: recharged.toFixed(2),
//           totalSpentInRange: spent.toFixed(2),
//           lastActivityAt,
//         };
//       })
//       .sort(
//         (a, b) => Number(b.totalSpentInRange) - Number(a.totalSpentInRange),
//       );

//     return {
//       summary: {
//         totalVipCustomers: total,
//         totalRechargedInRange: summaryRecharged.toFixed(2),
//         totalSpentInRange: summarySpent.toFixed(2),
//       },
//       customers: customersResult,
//       pagination: { page, pageSize, total },
//     };
//   }
//   // NEW - Peak Hours Report. Groups every paid play by the hour of
//   // day it happened in, answering "when is the floor busiest" for
//   // staffing decisions. Scoped to type: "deduct" only (a play), not
//   // recharges/reversals - "when are people playing" is a different
//   // question from "when do we collect payments."
//   async getPeakHoursReport(
//     creator: CreatorContext,
//     query: { startDate: string; endDate: string; locationId?: string },
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );
//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);

//     const where: any = {
//       type: "deduct",
//       createdAt: { [Op.between]: [startDate, endDate] },
//     };
//     if (locationFilter) where.locationId = locationFilter;

//     const txs = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );

//     // 24 buckets, one per hour of day (0-23), aggregated across every
//     // day in the range - "6 PM is busy" regardless of which specific
//     // date it fell on.
//     const hourly = Array.from({ length: 24 }, (_, hour) => ({
//       hour,
//       totalPlays: 0,
//       totalRevenue: 0,
//     }));

//     for (const t of txs as any[]) {
//       // FIXED - was `new Date(t.createdAt).getHours()`, which reads
//       // the hour in the SERVER's own timezone (UTC on Railway), not
//       // IST - a 9 PM IST sale was bucketed as 3 PM, and anything in
//       // the first ~5.5 hours of the IST day rolled onto the wrong
//       // hour-of-day bucket entirely. istHour (date.util.ts) is the
//       // correct, IST-aware equivalent.
//       const hour = istHour(new Date(t.createdAt));
//       hourly[hour].totalPlays += 1;
//       hourly[hour].totalRevenue += parseFloat(t.finalAmount || "0");
//     }

//     const formatted = hourly.map((h) => ({
//       hour: h.hour,
//       label: this.formatHourLabel(h.hour),
//       totalPlays: h.totalPlays,
//       totalRevenue: Number(h.totalRevenue.toFixed(2)),
//     }));

//     const peakHour = [...formatted].sort(
//       (a, b) => b.totalPlays - a.totalPlays,
//     )[0];

//     // Also break down by day-of-week (0=Sunday...6=Saturday) - useful
//     // for "are weekends busier than weekdays" at a glance, without a
//     // separate endpoint.
//     const dayOfWeek = Array.from({ length: 7 }, (_, day) => ({
//       day,
//       label: [
//         "Sunday",
//         "Monday",
//         "Tuesday",
//         "Wednesday",
//         "Thursday",
//         "Friday",
//         "Saturday",
//       ][day],
//       totalPlays: 0,
//       totalRevenue: 0,
//     }));
//     for (const t of txs as any[]) {
//       // FIXED - was `new Date(t.createdAt).getDay()`, same UTC-vs-IST
//       // bug as the hourly bucketing above: a 1 AM IST Tuesday
//       // transaction is 7:30 PM UTC Monday, so getDay() was silently
//       // attributing early-morning sales to the PREVIOUS calendar day.
//       const day = istDayOfWeek(new Date(t.createdAt));
//       dayOfWeek[day].totalPlays += 1;
//       dayOfWeek[day].totalRevenue += parseFloat(t.finalAmount || "0");
//     }
//     const dayOfWeekFormatted = dayOfWeek.map((d) => ({
//       ...d,
//       totalRevenue: Number(d.totalRevenue.toFixed(2)),
//     }));

//     return {
//       summary: {
//         totalPlays: txs.length,
//         totalRevenue: Number(
//           (txs as any[])
//             .reduce((sum, t) => sum + parseFloat(t.finalAmount || "0"), 0)
//             .toFixed(2),
//         ),
//         peakHour: peakHour
//           ? { label: peakHour.label, totalPlays: peakHour.totalPlays }
//           : null,
//       },
//       hourly: formatted,
//       dayOfWeek: dayOfWeekFormatted,
//     };
//   }

//   private formatHourLabel(hour: number): string {
//     const period = hour < 12 ? "AM" : "PM";
//     const display = hour % 12 === 0 ? 12 : hour % 12;
//     return `${display} ${period}`;
//   }
//   // NEW - Staff Performance Report. Aggregates every staff-initiated
//   // transaction (cashierId present - excludes system-generated
//   // "deduct" rows from device taps, which have no cashier) by who
//   // processed it. Pagination is over the STAFF list, not raw
//   // transactions - same reasoning as Game Report's per-device
//   // pagination: the aggregated array is bounded by staff count (tens,
//   // not thousands), so slicing in memory after one query is both
//   // correct and cheap.
//   async getStaffPerformanceReport(
//     creator: CreatorContext,
//     query: StaffPerformanceReportQuery,
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );
//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 25;

//     const emptyResult = {
//       summary: { totalStaff: 0, totalCollection: "0.00", totalTransactions: 0 },
//       staff: [] as any[],
//       pagination: { total: 0, page, pageSize, totalPages: 1 },
//     };

//     const where: any = {
//       cashierId: { [Op.ne]: null },
//       createdAt: { [Op.between]: [startDate, endDate] },
//     };
//     if (locationFilter) where.locationId = locationFilter;

//     const txs = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );

//     // Separately fetch reversals PERFORMED by staff in this range -
//     // a different action (reversedBy) from the transactions above
//     // (cashierId), so it needs its own query rather than being
//     // folded into the same where clause.
//     const reversalWhere: any = {
//       isReversed: true,
//       reversedBy: { [Op.ne]: null },
//       reversedAt: { [Op.between]: [startDate, endDate] },
//     };
//     if (locationFilter) reversalWhere.locationId = locationFilter;
//     const reversalTxs = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       reversalWhere,
//     );

//     if (txs.length === 0 && reversalTxs.length === 0) return emptyResult;

//     const groups = new Map<string, any>();
//     const ensureGroup = (staffId: string, fallbackDate: Date) => {
//       if (!groups.has(staffId)) {
//         groups.set(staffId, {
//           staffId,
//           transactionCount: 0,
//           totalCollection: 0,
//           rechargeCount: 0,
//           rechargeAmount: 0,
//           reissueCount: 0,
//           reissueFeeAmount: 0,
//           ticketsAdded: 0,
//           reversalsPerformed: 0,
//           lastActivityAt: fallbackDate,
//         });
//       }
//       return groups.get(staffId);
//     };

//     for (const t of txs as any[]) {
//       const g = ensureGroup(t.cashierId, t.createdAt);
//       g.transactionCount += 1;
//       const amt = parseFloat(t.finalAmount || "0");
//       if (new Date(t.createdAt) > new Date(g.lastActivityAt)) {
//         g.lastActivityAt = t.createdAt;
//       }
//       if (t.type === "recharge") {
//         g.rechargeCount += 1;
//         g.rechargeAmount += amt;
//         g.totalCollection += amt;
//       } else if (t.type === "reissue_fee") {
//         g.reissueCount += 1;
//         g.reissueFeeAmount += amt;
//         g.totalCollection += amt;
//       } else if (t.type === "ticket_credit") {
//         g.ticketsAdded += t.amountTickets || 0;
//       }
//     }

//     for (const t of reversalTxs as any[]) {
//       const g = ensureGroup(t.reversedBy, t.reversedAt);
//       g.reversalsPerformed += 1;
//       if (new Date(t.reversedAt) > new Date(g.lastActivityAt)) {
//         g.lastActivityAt = t.reversedAt;
//       }
//     }

//     const staffIds = [...groups.keys()];
//     const users = staffIds.length
//       ? await User.findAll({ where: { id: staffIds } })
//       : [];
//     const userMap = new Map(users.map((u) => [u.id, u.name]));

//     const allStaff = [...groups.values()]
//       .map((g) => ({
//         staffId: g.staffId,
//         staffName: userMap.get(g.staffId) ?? "Unknown",
//         transactionCount: g.transactionCount,
//         totalCollection: Number(g.totalCollection.toFixed(2)),
//         rechargeCount: g.rechargeCount,
//         rechargeAmount: Number(g.rechargeAmount.toFixed(2)),
//         reissueCount: g.reissueCount,
//         reissueFeeAmount: Number(g.reissueFeeAmount.toFixed(2)),
//         ticketsAdded: g.ticketsAdded,
//         reversalsPerformed: g.reversalsPerformed,
//         lastActivityAt: g.lastActivityAt,
//       }))
//       .sort((a, b) => b.totalCollection - a.totalCollection);

//     const total = allStaff.length;
//     const totalPages = Math.max(1, Math.ceil(total / pageSize));
//     const staff = allStaff.slice((page - 1) * pageSize, page * pageSize);

//     return {
//       summary: {
//         totalStaff: allStaff.length,
//         totalCollection: allStaff
//           .reduce((sum, s) => sum + s.totalCollection, 0)
//           .toFixed(2),
//         totalTransactions: allStaff.reduce(
//           (sum, s) => sum + s.transactionCount,
//           0,
//         ),
//       },
//       staff,
//       pagination: { total, page, pageSize, totalPages },
//     };
//   }

//   // NEW - Branch Comparison Report. Every branch the caller can see
//   // (all branches tenant-wide for tenant_super_admin, only their
//   // assigned branches for location_admin), WITH zero-activity
//   // branches still included - a branch that genuinely had no plays
//   // this range is itself a useful signal, not something to silently
//   // omit from the comparison. Pagination is over the branch list,
//   // which for any real tenant is small (tens at most).
//   async getBranchComparisonReport(
//     creator: CreatorContext,
//     query: BranchComparisonReportQuery,
//   ) {
//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 25;

//     const locationWhere: any = { tenantId: creator.tenantId };
//     if (creator.role !== "tenant_super_admin") {
//       locationWhere.id = { [Op.in]: creator.locationIds };
//     }
//     const allLocations = await Location.findAll({ where: locationWhere });

//     if (allLocations.length === 0) {
//       return {
//         summary: { totalBranches: 0, totalRevenue: "0.00", totalPlays: 0 },
//         branches: [],
//         pagination: { total: 0, page, pageSize, totalPages: 1 },
//       };
//     }

//     const locationIds = allLocations.map((l) => l.id);
//     const where: any = {
//       locationId: { [Op.in]: locationIds },
//       createdAt: { [Op.between]: [startDate, endDate] },
//     };
//     const txs = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );

//     const stats = new Map<
//       string,
//       {
//         totalPlays: number;
//         totalRevenue: number;
//         totalRecharged: number;
//         uniqueCustomers: Set<string>;
//       }
//     >();
//     for (const loc of allLocations) {
//       stats.set(loc.id, {
//         totalPlays: 0,
//         totalRevenue: 0,
//         totalRecharged: 0,
//         uniqueCustomers: new Set(),
//       });
//     }
//     for (const t of txs as any[]) {
//       const s = stats.get(t.locationId);
//       if (!s) continue;
//       const amt = parseFloat(t.finalAmount || "0");
//       if (t.type === "deduct") {
//         s.totalPlays += 1;
//         s.totalRevenue += amt;
//         s.uniqueCustomers.add(t.cardId);
//       } else if (t.type === "recharge") {
//         s.totalRecharged += amt;
//       }
//     }

//     const allBranches = allLocations
//       .map((loc) => {
//         const s = stats.get(loc.id)!;
//         return {
//           locationId: loc.id,
//           locationName: loc.name,
//           totalPlays: s.totalPlays,
//           totalRevenue: Number(s.totalRevenue.toFixed(2)),
//           totalRecharged: Number(s.totalRecharged.toFixed(2)),
//           uniqueCustomers: s.uniqueCustomers.size,
//         };
//       })
//       .sort((a, b) => b.totalRevenue - a.totalRevenue);

//     const total = allBranches.length;
//     const totalPages = Math.max(1, Math.ceil(total / pageSize));
//     const branches = allBranches.slice((page - 1) * pageSize, page * pageSize);

//     return {
//       summary: {
//         totalBranches: allBranches.length,
//         totalRevenue: allBranches
//           .reduce((sum, b) => sum + b.totalRevenue, 0)
//           .toFixed(2),
//         totalPlays: allBranches.reduce((sum, b) => sum + b.totalPlays, 0),
//       },
//       branches,
//       pagination: { total, page, pageSize, totalPages },
//     };
//   }

//   // NEW - New vs Returning Customer Report. "New" means the
//   // customer's OWN account was created within the selected date
//   // range (Customer.createdAt) - not their first transaction, since
//   // a customer can be registered without immediately playing.
//   // "Returning" means they transacted in this range but their
//   // account predates it. This deliberately does NOT require a
//   // transaction to count as "new" - a walk-in who registers but
//   // hasn't recharged yet is still a genuinely new customer for
//   // growth-tracking purposes.
//   async getNewVsReturningReport(
//     creator: CreatorContext,
//     query: NewVsReturningReportQuery,
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );
//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 25;

//     const customerWhere: any = { tenantId: creator.tenantId };
//     if (locationFilter) {
//       customerWhere.locationId = Array.isArray(locationFilter)
//         ? { [Op.in]: locationFilter }
//         : locationFilter;
//     }

//     const newCustomerWhere: any = {
//       ...customerWhere,
//       createdAt: { [Op.between]: [startDate, endDate] },
//     };
//     const newCustomers = await Customer.findAll({ where: newCustomerWhere });
//     const newCustomerIds = new Set(newCustomers.map((c) => c.id));

//     // Returning = transacted in range AND their account predates
//     // the range start. Found via transactions (not a customer-table
//     // date filter), since "returning" is inherently about ACTIVITY,
//     // not registration.
//     const txWhere: any = { createdAt: { [Op.between]: [startDate, endDate] } };
//     if (locationFilter) txWhere.locationId = locationFilter;
//     const txs = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       txWhere,
//     );

//     const cardIds = [...new Set(txs.map((t) => t.cardId))];
//     const cards = cardIds.length
//       ? await Card.findAll({ where: { id: cardIds } })
//       : [];
//     const cardMap = new Map(cards.map((c) => [c.id, c]));

//     const activeCustomerIds = new Set<string>();
//     for (const t of txs) {
//       const card = cardMap.get(t.cardId);
//       if (card?.customerId) activeCustomerIds.add(card.customerId);
//     }

//     const returningCustomerIds = [...activeCustomerIds].filter(
//       (id) => !newCustomerIds.has(id),
//     );
//     const returningCustomers = returningCustomerIds.length
//       ? await Customer.findAll({ where: { id: returningCustomerIds } })
//       : [];

//     // Per-customer transaction totals, needed for both segments'
//     // detail rows.
//     const spendByCustomer = new Map<
//       string,
//       { recharged: number; spent: number; lastActivityAt: Date }
//     >();
//     for (const t of txs) {
//       const card = cardMap.get(t.cardId);
//       if (!card?.customerId) continue;
//       if (!spendByCustomer.has(card.customerId)) {
//         spendByCustomer.set(card.customerId, {
//           recharged: 0,
//           spent: 0,
//           lastActivityAt: t.createdAt,
//         });
//       }
//       const s = spendByCustomer.get(card.customerId)!;
//       const amt = parseFloat(t.finalAmount || "0");
//       if (t.type === "recharge") s.recharged += amt;
//       else if (t.type === "deduct") s.spent += amt;
//       if (new Date(t.createdAt) > new Date(s.lastActivityAt)) {
//         s.lastActivityAt = t.createdAt;
//       }
//     }

//     const buildRow = (c: any, segment: "new" | "returning") => {
//       const s = spendByCustomer.get(c.id);
//       return {
//         customerId: c.id,
//         customerName: c.name,
//         customerPhone: c.phone,
//         segment,
//         registeredAt: c.createdAt,
//         totalRecharged: (s?.recharged ?? 0).toFixed(2),
//         totalSpent: (s?.spent ?? 0).toFixed(2),
//         lastActivityAt: s?.lastActivityAt ?? null,
//       };
//     };

//     let allRows = [
//       ...newCustomers.map((c) => buildRow(c, "new")),
//       ...returningCustomers.map((c) => buildRow(c, "returning")),
//     ];

//     if (query.segment) {
//       allRows = allRows.filter((r) => r.segment === query.segment);
//     }
//     allRows.sort(
//       (a, b) =>
//         new Date(b.lastActivityAt ?? b.registeredAt).getTime() -
//         new Date(a.lastActivityAt ?? a.registeredAt).getTime(),
//     );

//     const total = allRows.length;
//     const totalPages = Math.max(1, Math.ceil(total / pageSize));
//     const customers = allRows.slice((page - 1) * pageSize, page * pageSize);

//     return {
//       summary: {
//         totalNew: newCustomers.length,
//         totalReturning: returningCustomers.length,
//         newCustomerRevenue: newCustomers
//           .reduce((sum, c) => sum + (spendByCustomer.get(c.id)?.spent ?? 0), 0)
//           .toFixed(2),
//         returningCustomerRevenue: returningCustomers
//           .reduce((sum, c) => sum + (spendByCustomer.get(c.id)?.spent ?? 0), 0)
//           .toFixed(2),
//       },
//       customers,
//       pagination: { total, page, pageSize, totalPages },
//     };
//   }
// }

// export default new ReportService();

// // export default new ReportService();
// import { Op } from "sequelize";
// import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// import paymentSplitRepository from "../repositories/paymentSplit.repository";
// import cardReissueRepository from "../repositories/cardReissue.repository";
// import customerPackageRepository from "../repositories/customerPackage.repository";
// import { LocationRepository } from "../repositories/location.repository";
// import Device from "../db/models/device";
// import { istStart, istEnd, istHour, istDayOfWeek } from "../utils/date.util";
// import { getPartyCollection } from "./partyCollection.service";

// import { ForbiddenError } from "../utils/errors/app.error";
// import User from "../db/models/user";
// import Customer from "../db/models/customer";
// import Card from "../db/models/card";
// import CardResetLog from "../db/models/cardResetingLog";
// import RedemptionItem from "../db/models/redemptionItem";
// import DirectSale from "../db/models/directSale";
// import DirectSaleItem from "../db/models/directSaleItem";
// import Location from "../db/models/location";
// import {
//   PaymentReportQuery,
//   LostCardReportQuery,
//   CustomerActivityReportQuery,
//   CustomerPackageReportQuery,
//   TokenRedeemReportQuery,
//   DirectSaleReportQuery,
//   CardReversalReportQuery,
//   VipCustomerReportQuery,
//   NewVsReturningReportQuery,
//   BranchComparisonReportQuery,
//   StaffPerformanceReportQuery,
// } from "../dto/report.dto";

// const locationRepository = new LocationRepository();

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// class ReportService {
//   private resolveLocationFilter(
//     creator: CreatorContext,
//     requestedLocationId?: string,
//   ): string[] | undefined {
//     if (creator.role === "tenant_super_admin") {
//       return requestedLocationId ? [requestedLocationId] : undefined;
//     }
//     if (
//       requestedLocationId &&
//       !creator.locationIds.includes(requestedLocationId)
//     ) {
//       throw new ForbiddenError(
//         "You don't have access to that branch's reports",
//       );
//     }
//     return creator.locationIds;
//   }

//   async getPaymentReport(creator: CreatorContext, query: PaymentReportQuery) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );

//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 50;

//     const where: any = {
//       type: "recharge",
//       createdAt: { [Op.between]: [startDate, endDate] },
//     };
//     if (locationFilter) where.locationId = locationFilter;
//     if (query.paymentMode) where.paymentMode = query.paymentMode;
//     if (query.cashierId) where.cashierId = query.cashierId;
//     if (!query.includeReversed) where.isReversed = false;

//     const [rows, total] = await Promise.all([
//       walletTransactionRepository.findForReport(
//         creator.tenantId,
//         where,
//         pageSize,
//         (page - 1) * pageSize,
//       ),
//       walletTransactionRepository.countForReport(creator.tenantId, where),
//     ]);

//     // MOVED UP (was fetched further down) - the online list below needs the
//     // full result set before the card / customer lookups run.
//     const allMatching = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );
//     // NEW - online (app / Razorpay) payments: no cashier is involved, so
//     // nobody at the counter knows where this money came from. Newest first,
//     // capped so a very long range cannot make the response huge (the totals
//     // below always count every one).
//     const ONLINE_LIST_CAP = 200;
//     const onlineAll = allMatching.filter((t) => t.cashierId === null);
//     const onlineListTxs = [...onlineAll]
//       .sort(
//         (a, b) =>
//           new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
//       )
//       .slice(0, ONLINE_LIST_CAP);

//     const cashierIds = [
//       ...new Set(rows.map((r) => r.cashierId).filter(Boolean)),
//     ] as string[];
//     const reversedByIds = [
//       ...new Set(rows.map((r) => (r as any).reversedBy).filter(Boolean)),
//     ] as string[];
//     const allUserIds = [...new Set([...cashierIds, ...reversedByIds])];
//     const users = allUserIds.length
//       ? await User.findAll({ where: { id: allUserIds } })
//       : [];
//     const userMap = new Map(users.map((u) => [u.id, u.name]));

//     const locationIds = [
//       ...new Set([...rows, ...onlineListTxs].map((r) => r.locationId)),
//     ];
//     const locations = await Promise.all(
//       locationIds.map((id) =>
//         locationRepository.findByIdForTenant(creator.tenantId, id),
//       ),
//     );
//     const locationMap = new Map(
//       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
//     );

//     // NEW - which card / which customer each payment was for (display
//     // only). Wallet transaction -> card -> customer, all tenant-scoped,
//     // and a missing/unassigned card or customer just shows "—".
//     //
//     // A card's CURRENT customer is not always who paid: when a card is
//     // reset or recycled, card.customerId is cleared and the card can go
//     // to someone else. Every such reset writes a card_reset_logs row
//     // holding the customer it had until that moment, so for a payment
//     // made BEFORE a later reset, the owner at payment time is that log's
//     // previousCustomerId (the first reset after the payment); only a
//     // payment made after the card's last reset belongs to the current
//     // customer. Read-only - no schema change.
//     const cardIds = [
//       ...new Set(
//         [...rows, ...onlineListTxs].map((r) => r.cardId).filter(Boolean),
//       ),
//     ] as string[];
//     const cards = cardIds.length
//       ? await Card.findAll({
//           where: { id: cardIds, tenantId: creator.tenantId },
//         })
//       : [];
//     const cardMap = new Map(cards.map((c) => [c.id, c]));
//     const resetLogs = cardIds.length
//       ? await CardResetLog.findAll({
//           where: { cardId: cardIds, tenantId: creator.tenantId },
//           order: [["createdAt", "ASC"]],
//         })
//       : [];
//     const resetsByCard = new Map<string, CardResetLog[]>();
//     for (const log of resetLogs) {
//       const list = resetsByCard.get(log.cardId) ?? [];
//       list.push(log);
//       resetsByCard.set(log.cardId, list);
//     }
//     const ownerAt = (cardId: string, paidAt: Date): string | null => {
//       const nextReset = (resetsByCard.get(cardId) ?? []).find(
//         (l) => new Date(l.createdAt).getTime() > new Date(paidAt).getTime(),
//       );
//       if (nextReset) return nextReset.previousCustomerId;
//       return cardMap.get(cardId)?.customerId ?? null;
//     };
//     const customerIds = [
//       ...new Set(
//         [
//           ...cards.map((c) => c.customerId),
//           ...resetLogs.map((l) => l.previousCustomerId),
//         ].filter(Boolean),
//       ),
//     ] as string[];
//     const customers = customerIds.length
//       ? await Customer.findAll({
//           where: { id: customerIds, tenantId: creator.tenantId },
//         })
//       : [];
//     const customerNameMap = new Map(customers.map((c) => [c.id, c.name]));

//     const detailedRows = await Promise.all(
//       rows.map(async (r) => {
//         const splits =
//           r.paymentMode === "MIXED"
//             ? await paymentSplitRepository.findByTransaction(
//                 creator.tenantId,
//                 r.id,
//               )
//             : [];
//         const card = r.cardId ? cardMap.get(r.cardId) : undefined;
//         const ownerId = r.cardId ? ownerAt(r.cardId, r.createdAt) : null;
//         return {
//           id: r.id,
//           createdAt: r.createdAt,
//           finalAmount: r.finalAmount,
//           amountMain: r.amountMain,
//           amountBonus: r.amountBonus,
//           paymentMode: r.paymentMode,
//           isReversed: (r as any).isReversed,
//           locationName: locationMap.get(r.locationId) ?? "—",
//           customerName: ownerId ? (customerNameMap.get(ownerId) ?? "—") : "—",
//           cardRfid: card?.rfidUid ?? "—",
//           cashierName: r.cashierId
//             ? (userMap.get(r.cashierId) ?? "Unknown")
//             : "System",
//           splits: splits.map((s) => ({
//             paymentMode: s.paymentMode,
//             amount: s.amount,
//           })),
//           reversal: (r as any).isReversed
//             ? {
//                 reason: (r as any).reversalReason,
//                 remarks: (r as any).reversalRemarks,
//                 reversedAt: (r as any).reversedAt,
//                 reversedByName: (r as any).reversedBy
//                   ? (userMap.get((r as any).reversedBy) ?? "Unknown")
//                   : null,
//               }
//             : null,
//         };
//       }),
//     );

//     const byTender: Record<string, number> = { CASH: 0, CARD: 0, UPI: 0 };

//     for (const t of allMatching) {
//       if (t.paymentMode === "MIXED") {
//         const splits = await paymentSplitRepository.findByTransaction(
//           creator.tenantId,
//           t.id,
//         );
//         for (const s of splits) {
//           byTender[s.paymentMode] =
//             (byTender[s.paymentMode] ?? 0) + parseFloat(s.amount);
//         }
//       } else if (t.paymentMode) {
//         byTender[t.paymentMode] =
//           (byTender[t.paymentMode] ?? 0) + parseFloat(t.finalAmount);
//       }
//     }

//     const totalCollected = Object.values(byTender).reduce((a, b) => a + b, 0);
//     const transactionCount = allMatching.length;

//     const reversedCount = await walletTransactionRepository.countForReport(
//       creator.tenantId,
//       {
//         ...where,
//         isReversed: true,
//       },
//     );

//     // NEW - party payments (booking_payments) were never part of this
//     // report, so a day with a Rs.32,100 party showed only the card money.
//     // They are returned SEPARATELY (not mixed into the paginated card
//     // rows above, and not added into totalCollected, so every existing
//     // number keeps its meaning) and the screen shows them as their own
//     // block with a combined grand total.
//     // Same filters as the report: branch, cashier (= who took the
//     // payment) and payment mode. A "MIXED" filter can never match a party
//     // payment (they are always one mode), so it yields none.
//     const partyTenderFilter =
//       query.paymentMode === "CASH" ||
//       query.paymentMode === "CARD" ||
//       query.paymentMode === "UPI"
//         ? (query.paymentMode.toLowerCase() as "cash" | "card" | "upi")
//         : undefined;
//     const party =
//       query.paymentMode && !partyTenderFilter
//         ? null
//         : await getPartyCollection({
//             tenantId: creator.tenantId,
//             locationIds: locationFilter,
//             from: startDate,
//             to: endDate,
//             recordedBy: query.cashierId,
//             tender: partyTenderFilter,
//             withRows: true,
//           });
//     const partyTotal = party?.total ?? 0;

//     // NEW - online money per tender (online payments are always a single
//     // CARD or UPI tender, never MIXED). In-store = summary - online.
//     const onlineByTender: Record<string, number> = { CASH: 0, CARD: 0, UPI: 0 };
//     let onlineTotal = 0;
//     for (const t of onlineAll) {
//       const amt = parseFloat(t.finalAmount);
//       onlineTotal += amt;
//       if (t.paymentMode && t.paymentMode !== "MIXED") {
//         onlineByTender[t.paymentMode] =
//           (onlineByTender[t.paymentMode] ?? 0) + amt;
//       }
//     }
//     const onlinePayments = onlineListTxs.map((t) => {
//       const ownerId = t.cardId ? ownerAt(t.cardId, t.createdAt) : null;
//       const original = (t as any).originalPaymentMode as string | null;
//       return {
//         id: t.id,
//         createdAt: t.createdAt,
//         amount: t.finalAmount,
//         tender: t.paymentMode,
//         // set when staff corrected the mode afterwards (e.g. UPI -> CARD)
//         originalTender:
//           original && original !== t.paymentMode ? original : null,
//         customerName: ownerId ? (customerNameMap.get(ownerId) ?? "—") : "—",
//         cardRfid: t.cardId ? (cardMap.get(t.cardId)?.rfidUid ?? "—") : "—",
//         locationName: locationMap.get(t.locationId) ?? "—",
//         isReversed: !!(t as any).isReversed,
//       };
//     });

//     return {
//       // NEW - app / online payments, already counted inside summary.
//       online: {
//         total: onlineTotal.toFixed(2),
//         count: onlineAll.length,
//         byTender: {
//           CASH: onlineByTender.CASH.toFixed(2),
//           CARD: onlineByTender.CARD.toFixed(2),
//           UPI: onlineByTender.UPI.toFixed(2),
//         },
//         payments: onlinePayments,
//         listCapped: onlineAll.length > ONLINE_LIST_CAP,
//       },
//       party: {
//         total: partyTotal.toFixed(2),
//         count: party?.count ?? 0,
//         byTender: {
//           CASH: (party?.byTender.cash ?? 0).toFixed(2),
//           CARD: (party?.byTender.card ?? 0).toFixed(2),
//           UPI: (party?.byTender.upi ?? 0).toFixed(2),
//         },
//         reversedTotal: (party?.reversedTotal ?? 0).toFixed(2),
//         reversedCount: party?.reversedCount ?? 0,
//         // every payment in the range, newest last; voided ones flagged
//         payments: party?.rows ?? [],
//         // card money + party money, per mode and overall
//         grandTotal: (totalCollected + partyTotal).toFixed(2),
//         grandByTender: {
//           CASH: (byTender.CASH + (party?.byTender.cash ?? 0)).toFixed(2),
//           CARD: (byTender.CARD + (party?.byTender.card ?? 0)).toFixed(2),
//           UPI: (byTender.UPI + (party?.byTender.upi ?? 0)).toFixed(2),
//         },
//       },
//       summary: {
//         totalCollected: totalCollected.toFixed(2),
//         transactionCount,
//         averageTransaction:
//           transactionCount > 0
//             ? (totalCollected / transactionCount).toFixed(2)
//             : "0.00",
//         byTender: {
//           CASH: byTender.CASH.toFixed(2),
//           CARD: byTender.CARD.toFixed(2),
//           UPI: byTender.UPI.toFixed(2),
//         },
//         reversedCount,
//       },
//       transactions: detailedRows,
//       pagination: { page, pageSize, total },
//     };
//   }

//   async getLostCardReport(creator: CreatorContext, query: LostCardReportQuery) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );

//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 50;

//     const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
//     if (locationFilter) where.locationId = locationFilter;
//     if (query.reason) where.reason = query.reason;

//     const [rows, total] = await Promise.all([
//       cardReissueRepository.findForReport(
//         creator.tenantId,
//         where,
//         pageSize,
//         (page - 1) * pageSize,
//       ),
//       cardReissueRepository.countForReport(creator.tenantId, where),
//     ]);

//     const staffIds = [...new Set(rows.map((r) => r.reissuedBy))];
//     const customerIds = [...new Set(rows.map((r) => r.customerId))];
//     const [staff, customers] = await Promise.all([
//       staffIds.length
//         ? User.findAll({ where: { id: staffIds } })
//         : Promise.resolve([]),
//       customerIds.length
//         ? Customer.findAll({ where: { id: customerIds } })
//         : Promise.resolve([]),
//     ]);
//     const staffMap = new Map(staff.map((u) => [u.id, u.name]));
//     const customerMap = new Map(
//       customers.map((c) => [c.id, { name: c.name, phone: c.phone }]),
//     );

//     const locationIds = [...new Set(rows.map((r) => r.locationId))];
//     const locations = await Promise.all(
//       locationIds.map((id) =>
//         locationRepository.findByIdForTenant(creator.tenantId, id),
//       ),
//     );
//     const locationMap = new Map(
//       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
//     );

//     const feeTransactionIds = rows
//       .map((r) => r.feeTransactionId)
//       .filter(Boolean) as string[];
//     const feeTransactions = feeTransactionIds.length
//       ? await Promise.all(
//           feeTransactionIds.map((id) =>
//             walletTransactionRepository.findByIdForTenant(creator.tenantId, id),
//           ),
//         )
//       : [];
//     const feeTxMap = new Map(
//       feeTransactions.filter(Boolean).map((t) => [t!.id, t!]),
//     );

//     const detailedRows = await Promise.all(
//       rows.map(async (r) => {
//         const feeTx = r.feeTransactionId
//           ? feeTxMap.get(r.feeTransactionId)
//           : null;
//         const splits =
//           feeTx?.paymentMode === "MIXED"
//             ? await paymentSplitRepository.findByTransaction(
//                 creator.tenantId,
//                 feeTx.id,
//               )
//             : [];
//         return {
//           id: r.id,
//           createdAt: r.createdAt,
//           oldCardRfid: (r as any).oldCard?.rfidUid ?? "—",
//           newCardRfid: (r as any).newCard?.rfidUid ?? "—",
//           customerName: customerMap.get(r.customerId)?.name ?? "Unknown",
//           customerPhone: customerMap.get(r.customerId)?.phone ?? "—",
//           locationName: locationMap.get(r.locationId) ?? "—",
//           reissuedByName: staffMap.get(r.reissuedBy) ?? "Unknown",
//           reason: r.reason,
//           remarks: r.remarks,
//           feeAmount: feeTx?.finalAmount ?? "0.00",
//           feePaymentMode: feeTx?.paymentMode ?? null,
//           feeSplits: splits.map((s) => ({
//             paymentMode: s.paymentMode,
//             amount: s.amount,
//           })),
//           mainBalanceCarried: r.mainBalanceCarried,
//           bonusBalanceCarried: r.bonusBalanceCarried,
//           ticketBalanceCarried: r.ticketBalanceCarried,
//         };
//       }),
//     );

//     const allMatching = await cardReissueRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );
//     let totalFees = 0;
//     let totalBalanceProtected = 0;
//     const byReason: Record<string, number> = {
//       lost: 0,
//       damaged: 0,
//       stolen: 0,
//       other: 0,
//     };

//     for (const r of allMatching) {
//       byReason[r.reason] = (byReason[r.reason] ?? 0) + 1;
//       totalBalanceProtected +=
//         parseFloat(r.mainBalanceCarried) + parseFloat(r.bonusBalanceCarried);
//       if (r.feeTransactionId) {
//         const tx = await walletTransactionRepository.findByIdForTenant(
//           creator.tenantId,
//           r.feeTransactionId,
//         );
//         if (tx) totalFees += parseFloat(tx.finalAmount);
//       }
//     }

//     const totalReissues = allMatching.length;

//     return {
//       summary: {
//         totalReissues,
//         totalFeesCollected: totalFees.toFixed(2),
//         averageFee:
//           totalReissues > 0 ? (totalFees / totalReissues).toFixed(2) : "0.00",
//         totalBalanceProtected: totalBalanceProtected.toFixed(2),
//         byReason,
//       },
//       reissues: detailedRows,
//       pagination: { page, pageSize, total },
//     };
//   }

//   // NEW - Customer Activity / Balance Report. Grouped BY CUSTOMER (not
//   // by transaction), across ALL their transactions in the range,
//   // regardless of which card was used - a reissue mid-day shouldn't
//   // split a customer's day into two invisible halves. Pagination
//   // happens AFTER grouping, since the unit here is "a customer," not
//   // "a row."
//   // async getCustomerActivityReport(
//   //   creator: CreatorContext,
//   //   query: CustomerActivityReportQuery,
//   // ) {
//   //   const locationFilter = this.resolveLocationFilter(
//   //     creator,
//   //     query.locationId,
//   //   );
//   //   const startDate = new Date(`${query.startDate}T00:00:00`);
//   //   const endDate = new Date(`${query.endDate}T23:59:59`);
//   //   const page = query.page ?? 1;
//   //   const pageSize = query.pageSize ?? 25;

//   //   const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
//   //   if (locationFilter) where.locationId = locationFilter;

//   //   const emptyResult = {
//   //     summary: {
//   //       totalCustomers: 0,
//   //       totalRecharged: "0.00",
//   //       totalSpent: "0.00",
//   //       totalReversed: "0.00",
//   //       totalReissueFees: "0.00",
//   //     },
//   //     customers: [] as any[],
//   //     pagination: { page, pageSize, total: 0 },
//   //   };

//   //   const allTxs = await walletTransactionRepository.findAllForReport(
//   //     creator.tenantId,
//   //     where,
//   //   );
//   //   if (allTxs.length === 0) return emptyResult;

//   //   const cardIds = [...new Set(allTxs.map((t) => t.cardId))];
//   //   const cards = await Card.findAll({ where: { id: cardIds } });
//   //   const cardMap = new Map(cards.map((c) => [c.id, c]));

//   //   const customerIds = [
//   //     ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
//   //   ] as string[];
//   //   let matchedCustomers = customerIds.length
//   //     ? await Customer.findAll({ where: { id: customerIds } })
//   //     : [];
//   //   if (query.search) {
//   //     const term = query.search.toLowerCase();
//   //     matchedCustomers = matchedCustomers.filter(
//   //       (c) =>
//   //         (c.name ?? "").toLowerCase().includes(term) ||
//   //         (c.phone ?? "").includes(term),
//   //     );
//   //   }
//   //   const allowedCustomerIds = new Set(matchedCustomers.map((c) => c.id));
//   //   const customerMap = new Map(matchedCustomers.map((c) => [c.id, c]));
//   //   if (allowedCustomerIds.size === 0) return emptyResult;

//   //   const staffIds = [
//   //     ...new Set(allTxs.map((t) => t.cashierId).filter(Boolean)),
//   //   ] as string[];
//   //   const reversedByIds = [
//   //     ...new Set(allTxs.map((t) => (t as any).reversedBy).filter(Boolean)),
//   //   ] as string[];
//   //   const allUserIds = [...new Set([...staffIds, ...reversedByIds])];
//   //   const users = allUserIds.length
//   //     ? await User.findAll({ where: { id: allUserIds } })
//   //     : [];
//   //   const userMap = new Map(users.map((u) => [u.id, u.name]));

//   //   const groups = new Map<string, any>();
//   //   for (const t of allTxs) {
//   //     const card = cardMap.get(t.cardId);
//   //     if (!card || !card.customerId || !allowedCustomerIds.has(card.customerId))
//   //       continue;

//   //     if (!groups.has(card.customerId)) {
//   //       groups.set(card.customerId, {
//   //         customerId: card.customerId,
//   //         totalRecharged: 0,
//   //         totalSpent: 0,
//   //         totalReversed: 0,
//   //         totalReissueFees: 0,
//   //         ticketsWon: 0,
//   //         ticketsDeposited: 0,
//   //         transactionCount: 0,
//   //         lastActivityAt: t.createdAt,
//   //         cardsTouched: new Set<string>(),
//   //         rawTxs: [] as any[],
//   //       });
//   //     }
//   //     const g = groups.get(card.customerId);
//   //     g.transactionCount += 1;
//   //     g.cardsTouched.add(card.id);
//   //     if (new Date(t.createdAt) > new Date(g.lastActivityAt))
//   //       g.lastActivityAt = t.createdAt;

//   //     const finalAmount = parseFloat(t.finalAmount || "0");
//   //     if (t.type === "recharge") g.totalRecharged += finalAmount;
//   //     else if (t.type === "deduct") g.totalSpent += finalAmount;
//   //     else if (t.type === "reversal") g.totalReversed += finalAmount;
//   //     else if (t.type === "reissue_fee") g.totalReissueFees += finalAmount;
//   //     else if (t.type === "ticket_credit") g.ticketsWon += t.amountTickets || 0;
//   //     else if (t.type === "ticket_deposit")
//   //       g.ticketsDeposited += t.amountTickets || 0;

//   //     g.rawTxs.push(t);
//   //   }

//   //   let summaryRecharged = 0,
//   //     summarySpent = 0,
//   //     summaryReversed = 0,
//   //     summaryReissueFees = 0;
//   //   for (const g of groups.values()) {
//   //     summaryRecharged += g.totalRecharged;
//   //     summarySpent += g.totalSpent;
//   //     summaryReversed += g.totalReversed;
//   //     summaryReissueFees += g.totalReissueFees;
//   //   }

//   //   const allGroups = [...groups.values()].sort(
//   //     (a, b) =>
//   //       new Date(b.lastActivityAt).getTime() -
//   //       new Date(a.lastActivityAt).getTime(),
//   //   );
//   //   const total = allGroups.length;
//   //   const pageGroups = allGroups.slice((page - 1) * pageSize, page * pageSize);

//   //   // Splits/reversal detail only enriched for the CURRENT PAGE's
//   //   // transactions - doing this for every customer in the whole date
//   //   // range upfront would be wasteful for a busy day.
//   //   const customers = await Promise.all(
//   //     pageGroups.map(async (g) => {
//   //       const customer = customerMap.get(g.customerId);
//   //       const cardsTouched = [...g.cardsTouched]
//   //         .map((id) => cardMap.get(id))
//   //         .filter(Boolean) as any[];
//   //       const activeCard =
//   //         cardsTouched.find((c) => c.status === "active") ??
//   //         cardsTouched[cardsTouched.length - 1];

//   //       const sortedRaw = [...g.rawTxs].sort(
//   //         (a: any, b: any) =>
//   //           new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
//   //       );

//   //       const transactions = await Promise.all(
//   //         sortedRaw.map(async (t: any) => {
//   //           const card = cardMap.get(t.cardId);
//   //           const splits =
//   //             t.paymentMode === "MIXED"
//   //               ? await paymentSplitRepository.findByTransaction(
//   //                   creator.tenantId,
//   //                   t.id,
//   //                 )
//   //               : [];
//   //           return {
//   //             id: t.id,
//   //             createdAt: t.createdAt,
//   //             type: t.type,
//   //             cardRfid: card?.rfidUid ?? "—",
//   //             finalAmount: t.finalAmount,
//   //             amountMain: t.amountMain,
//   //             amountBonus: t.amountBonus,
//   //             amountTickets: t.amountTickets,
//   //             paymentMode: t.paymentMode,
//   //             splits: splits.map((s) => ({
//   //               paymentMode: s.paymentMode,
//   //               amount: s.amount,
//   //             })),
//   //             isReversed: t.isReversed,
//   //             cashierName: t.cashierId
//   //               ? (userMap.get(t.cashierId) ?? "Unknown")
//   //               : "System",
//   //             reversal: t.isReversed
//   //               ? {
//   //                   reason: t.reversalReason,
//   //                   remarks: t.reversalRemarks,
//   //                   reversedAt: t.reversedAt,
//   //                   reversedByName: t.reversedBy
//   //                     ? (userMap.get(t.reversedBy) ?? "Unknown")
//   //                     : null,
//   //                 }
//   //               : null,
//   //           };
//   //         }),
//   //       );

//   //       return {
//   //         customerId: g.customerId,
//   //         customerName: customer?.name ?? "Unknown",
//   //         customerPhone: customer?.phone ?? "—",
//   //         cardRfid: activeCard?.rfidUid ?? "—",
//   //         cardStatus: activeCard?.status ?? "unassigned",
//   //         currentMainBalance: activeCard?.mainBalance ?? "0.00",
//   //         currentBonusBalance: activeCard?.bonusBalance ?? "0.00",
//   //         currentTicketBalance: activeCard?.ticketBalance ?? 0,
//   //         totalRecharged: g.totalRecharged.toFixed(2),
//   //         totalSpent: g.totalSpent.toFixed(2),
//   //         totalReversed: g.totalReversed.toFixed(2),
//   //         totalReissueFees: g.totalReissueFees.toFixed(2),
//   //         ticketsWon: g.ticketsWon,
//   //         ticketsDeposited: g.ticketsDeposited,
//   //         transactionCount: g.transactionCount,
//   //         lastActivityAt: g.lastActivityAt,
//   //         multipleCardsUsed: cardsTouched.length > 1,
//   //         transactions,
//   //       };
//   //     }),
//   //   );

//   //   return {
//   //     summary: {
//   //       totalCustomers: total,
//   //       totalRecharged: summaryRecharged.toFixed(2),
//   //       totalSpent: summarySpent.toFixed(2),
//   //       totalReversed: summaryReversed.toFixed(2),
//   //       totalReissueFees: summaryReissueFees.toFixed(2),
//   //     },
//   //     customers,
//   //     pagination: { page, pageSize, total },
//   //   };
//   // }
//   async getCustomerActivityReport(
//     creator: CreatorContext,
//     query: CustomerActivityReportQuery,
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );
//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 25;

//     const emptyResult = {
//       summary: {
//         totalCustomers: 0,
//         totalRecharged: "0.00",
//         totalSpent: "0.00",
//         totalReversed: "0.00",
//         totalReissueFees: "0.00",
//       },
//       customers: [] as any[],
//       pagination: { page, pageSize, total: 0 },
//     };

//     // Tap-to-filter. A tapped RFID resolves to exactly one customer,
//     // bypassing the fuzzy name/phone search entirely - a wrong card
//     // scanned or a card with no customer both surface as an explicit
//     // tapError, rather than silently falling back to "show everyone,"
//     // which would be a confusing failure mode right at a cashier
//     // counter.
//     let tapFilterCustomerId: string | undefined;
//     if (query.rfidUid) {
//       const tappedCard = await Card.findOne({
//         where: { tenantId: creator.tenantId, rfidUid: query.rfidUid },
//       });
//       if (!tappedCard || !tappedCard.customerId) {
//         return {
//           ...emptyResult,
//           tapError: !tappedCard
//             ? "No card registered with this RFID"
//             : "This card isn't linked to a customer yet",
//         };
//       }
//       tapFilterCustomerId = tappedCard.customerId;
//     }

//     const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
//     if (locationFilter) where.locationId = locationFilter;

//     const allTxs = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );
//     if (allTxs.length === 0) return emptyResult;

//     const cardIds = [...new Set(allTxs.map((t) => t.cardId))];
//     const cards = await Card.findAll({ where: { id: cardIds } });
//     const cardMap = new Map(cards.map((c) => [c.id, c]));

//     // NEW - device batch-lookup, same pattern getTransactionHistory()
//     // already uses in card.service.ts. Without this, every play row
//     // shows a generic "Play / Deduction" label with no way to tell
//     // which physical machine it happened on.
//     const deviceIds = [
//       ...new Set(allTxs.map((t: any) => t.deviceId).filter(Boolean)),
//     ] as string[];
//     const devices = deviceIds.length
//       ? await Device.findAll({
//           where: { id: deviceIds },
//           attributes: ["id", "name", "machineNo"],
//         })
//       : [];
//     const deviceMap = new Map(devices.map((d) => [d.id, d]));

//     const customerIds = [
//       ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
//     ] as string[];
//     let matchedCustomers = customerIds.length
//       ? await Customer.findAll({ where: { id: customerIds } })
//       : [];

//     // Tap-filter takes priority over the text search box. If both are
//     // somehow present in one request, the tap wins - it's the more
//     // precise, deliberate action.
//     if (tapFilterCustomerId) {
//       matchedCustomers = matchedCustomers.filter(
//         (c) => c.id === tapFilterCustomerId,
//       );
//     } else if (query.search) {
//       const term = query.search.toLowerCase();
//       matchedCustomers = matchedCustomers.filter(
//         (c) =>
//           (c.name ?? "").toLowerCase().includes(term) ||
//           (c.phone ?? "").includes(term),
//       );
//     }
//     const allowedCustomerIds = new Set(matchedCustomers.map((c) => c.id));
//     const customerMap = new Map(matchedCustomers.map((c) => [c.id, c]));
//     if (allowedCustomerIds.size === 0) {
//       // A tap that resolved to a real customer with no transactions in
//       // this date range deserves a different message than a generic
//       // "no results" - the customer exists, they just didn't transact
//       // within the selected range.
//       if (tapFilterCustomerId) {
//         return {
//           ...emptyResult,
//           tapError: "No activity for this customer in the selected date range",
//         };
//       }
//       return emptyResult;
//     }

//     const staffIds = [
//       ...new Set(allTxs.map((t) => t.cashierId).filter(Boolean)),
//     ] as string[];
//     const reversedByIds = [
//       ...new Set(allTxs.map((t) => (t as any).reversedBy).filter(Boolean)),
//     ] as string[];
//     const allUserIds = [...new Set([...staffIds, ...reversedByIds])];
//     const users = allUserIds.length
//       ? await User.findAll({ where: { id: allUserIds } })
//       : [];
//     const userMap = new Map(users.map((u) => [u.id, u.name]));

//     const groups = new Map<string, any>();
//     for (const t of allTxs) {
//       const card = cardMap.get(t.cardId);
//       if (!card || !card.customerId || !allowedCustomerIds.has(card.customerId))
//         continue;

//       if (!groups.has(card.customerId)) {
//         groups.set(card.customerId, {
//           customerId: card.customerId,
//           totalRecharged: 0,
//           totalSpent: 0,
//           totalReversed: 0,
//           totalReissueFees: 0,
//           ticketsWon: 0,
//           ticketsDeposited: 0,
//           transactionCount: 0,
//           lastActivityAt: t.createdAt,
//           cardsTouched: new Set<string>(),
//           rawTxs: [] as any[],
//         });
//       }
//       const g = groups.get(card.customerId);
//       g.transactionCount += 1;
//       g.cardsTouched.add(card.id);
//       if (new Date(t.createdAt) > new Date(g.lastActivityAt))
//         g.lastActivityAt = t.createdAt;

//       const finalAmount = parseFloat(t.finalAmount || "0");
//       if (t.type === "recharge") g.totalRecharged += finalAmount;
//       else if (t.type === "deduct") g.totalSpent += finalAmount;
//       else if (t.type === "reversal") g.totalReversed += finalAmount;
//       else if (t.type === "reissue_fee") g.totalReissueFees += finalAmount;
//       else if (t.type === "ticket_credit") g.ticketsWon += t.amountTickets || 0;
//       else if (t.type === "ticket_deposit")
//         g.ticketsDeposited += t.amountTickets || 0;

//       g.rawTxs.push(t);
//     }

//     let summaryRecharged = 0,
//       summarySpent = 0,
//       summaryReversed = 0,
//       summaryReissueFees = 0;
//     for (const g of groups.values()) {
//       summaryRecharged += g.totalRecharged;
//       summarySpent += g.totalSpent;
//       summaryReversed += g.totalReversed;
//       summaryReissueFees += g.totalReissueFees;
//     }

//     const allGroups = [...groups.values()].sort(
//       (a, b) =>
//         new Date(b.lastActivityAt).getTime() -
//         new Date(a.lastActivityAt).getTime(),
//     );
//     const total = allGroups.length;
//     const pageGroups = allGroups.slice((page - 1) * pageSize, page * pageSize);

//     // Splits/reversal detail only enriched for the CURRENT PAGE's
//     // transactions - doing this for every customer in the whole date
//     // range upfront would be wasteful for a busy day.
//     const customers = await Promise.all(
//       pageGroups.map(async (g) => {
//         const customer = customerMap.get(g.customerId);
//         const cardsTouched = [...g.cardsTouched]
//           .map((id) => cardMap.get(id))
//           .filter(Boolean) as any[];
//         const activeCard =
//           cardsTouched.find((c) => c.status === "active") ??
//           cardsTouched[cardsTouched.length - 1];

//         const sortedRaw = [...g.rawTxs].sort(
//           (a: any, b: any) =>
//             new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
//         );

//         const transactions = await Promise.all(
//           sortedRaw.map(async (t: any) => {
//             const card = cardMap.get(t.cardId);
//             const splits =
//               t.paymentMode === "MIXED"
//                 ? await paymentSplitRepository.findByTransaction(
//                     creator.tenantId,
//                     t.id,
//                   )
//                 : [];
//             return {
//               id: t.id,
//               createdAt: t.createdAt,
//               type: t.type,
//               cardRfid: card?.rfidUid ?? "—",
//               finalAmount: t.finalAmount,
//               amountMain: t.amountMain,
//               amountBonus: t.amountBonus,
//               amountTickets: t.amountTickets,
//               paymentMode: t.paymentMode,
//               // NEW - which physical machine this play happened on,
//               // so the frontend can show the actual game name instead
//               // of a generic "Play / Deduction" label.
//               deviceName: t.deviceId
//                 ? (deviceMap.get(t.deviceId)?.name ?? "Unknown device")
//                 : null,
//               machineNo: t.deviceId
//                 ? (deviceMap.get(t.deviceId)?.machineNo ?? null)
//                 : null,
//               splits: splits.map((s) => ({
//                 paymentMode: s.paymentMode,
//                 amount: s.amount,
//               })),
//               isReversed: t.isReversed,
//               cashierName: t.cashierId
//                 ? (userMap.get(t.cashierId) ?? "Unknown")
//                 : "System",
//               reversal: t.isReversed
//                 ? {
//                     reason: t.reversalReason,
//                     remarks: t.reversalRemarks,
//                     reversedAt: t.reversedAt,
//                     reversedByName: t.reversedBy
//                       ? (userMap.get(t.reversedBy) ?? "Unknown")
//                       : null,
//                   }
//                 : null,
//             };
//           }),
//         );

//         return {
//           customerId: g.customerId,
//           customerName: customer?.name ?? "Unknown",
//           customerPhone: customer?.phone ?? "—",
//           cardRfid: activeCard?.rfidUid ?? "—",
//           cardStatus: activeCard?.status ?? "unassigned",
//           currentMainBalance: activeCard?.mainBalance ?? "0.00",
//           currentBonusBalance: activeCard?.bonusBalance ?? "0.00",
//           currentTicketBalance: activeCard?.ticketBalance ?? 0,
//           totalRecharged: g.totalRecharged.toFixed(2),
//           totalSpent: g.totalSpent.toFixed(2),
//           totalReversed: g.totalReversed.toFixed(2),
//           totalReissueFees: g.totalReissueFees.toFixed(2),
//           ticketsWon: g.ticketsWon,
//           ticketsDeposited: g.ticketsDeposited,
//           transactionCount: g.transactionCount,
//           lastActivityAt: g.lastActivityAt,
//           multipleCardsUsed: cardsTouched.length > 1,
//           transactions,
//         };
//       }),
//     );

//     return {
//       summary: {
//         totalCustomers: total,
//         totalRecharged: summaryRecharged.toFixed(2),
//         totalSpent: summarySpent.toFixed(2),
//         totalReversed: summaryReversed.toFixed(2),
//         totalReissueFees: summaryReissueFees.toFixed(2),
//       },
//       customers,
//       pagination: { page, pageSize, total },
//     };
//   }
//   // NEW - Customer Package Report. Full matching set fetched, then
//   // filtered/paginated in JS (same tradeoff already accepted elsewhere
//   // in this service) - simpler and correct when a package-type filter
//   // is applied, since that field lives on the associated Package row,
//   // not on customer_packages itself.
//   async getCustomerPackageReport(
//     creator: CreatorContext,
//     query: CustomerPackageReportQuery,
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );
//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 25;

//     const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
//     if (locationFilter) where.locationId = locationFilter;

//     const allRecords = await customerPackageRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );
//     const filtered = query.packageType
//       ? allRecords.filter((r: any) => r.Package?.type === query.packageType)
//       : allRecords;

//     const total = filtered.length;
//     if (total === 0) {
//       return {
//         summary: {
//           totalAssigned: 0,
//           totalRevenue: "0.00",
//           totalBonusCredited: "0.00",
//           byType: {},
//         },
//         assignments: [],
//         pagination: { page, pageSize, total: 0 },
//       };
//     }

//     const sorted = [...filtered].sort(
//       (a: any, b: any) =>
//         new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
//     );
//     const pageRecords = sorted.slice((page - 1) * pageSize, page * pageSize);

//     const customerIds = [...new Set(pageRecords.map((r: any) => r.customerId))];
//     const cardIds = [
//       ...new Set(pageRecords.map((r: any) => r.cardId).filter(Boolean)),
//     ];
//     const staffIds = [
//       ...new Set(pageRecords.map((r: any) => r.assignedBy).filter(Boolean)),
//     ];
//     const locationIds = [...new Set(pageRecords.map((r: any) => r.locationId))];

//     const [customers, cards, staff, locations] = await Promise.all([
//       customerIds.length
//         ? Customer.findAll({ where: { id: customerIds } })
//         : Promise.resolve([]),
//       cardIds.length
//         ? Card.findAll({ where: { id: cardIds } })
//         : Promise.resolve([]),
//       staffIds.length
//         ? User.findAll({ where: { id: staffIds } })
//         : Promise.resolve([]),
//       Promise.all(
//         locationIds.map((id: string) =>
//           locationRepository.findByIdForTenant(creator.tenantId, id),
//         ),
//       ),
//     ]);
//     const customerMap = new Map(customers.map((c) => [c.id, c]));
//     const cardMap = new Map(cards.map((c) => [c.id, c]));
//     const staffMap = new Map(staff.map((u) => [u.id, u.name]));
//     const locationMap = new Map(
//       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
//     );

//     const assignments = pageRecords.map((r: any) => ({
//       id: r.id,
//       createdAt: r.createdAt,
//       packageName: r.Package?.name ?? "Unknown",
//       packageType: r.Package?.type ?? "other",
//       customerName: customerMap.get(r.customerId)?.name ?? "Unknown",
//       customerPhone: customerMap.get(r.customerId)?.phone ?? "—",
//       cardRfid: r.cardId ? (cardMap.get(r.cardId)?.rfidUid ?? "—") : "—",
//       locationName: locationMap.get(r.locationId) ?? "—",
//       assignedByName: r.assignedBy
//         ? (staffMap.get(r.assignedBy) ?? "Unknown")
//         : "System",
//       amountPaid: r.amountPaid,
//       bonusCredited: r.bonusCredited,
//       guestCount: r.guestCount,
//       durationHours: r.durationHours,
//       expiresAt: r.expiresAt,
//       status: r.status,
//     }));

//     let totalRevenue = 0,
//       totalBonus = 0;
//     const byType: Record<string, { count: number; revenue: number }> = {};
//     for (const r of filtered as any[]) {
//       totalRevenue += parseFloat(r.amountPaid || "0");
//       totalBonus += parseFloat(r.bonusCredited || "0");
//       const type = r.Package?.type ?? "other";
//       if (!byType[type]) byType[type] = { count: 0, revenue: 0 };
//       byType[type].count += 1;
//       byType[type].revenue += parseFloat(r.amountPaid || "0");
//     }
//     const byTypeFormatted = Object.fromEntries(
//       Object.entries(byType).map(([k, v]) => [
//         k,
//         { count: v.count, revenue: v.revenue.toFixed(2) },
//       ]),
//     );

//     return {
//       summary: {
//         totalAssigned: total,
//         totalRevenue: totalRevenue.toFixed(2),
//         totalBonusCredited: totalBonus.toFixed(2),
//         byType: byTypeFormatted,
//       },
//       assignments,
//       pagination: { page, pageSize, total },
//     };
//   }

//   // NEW - shows the full ticket story in one place: tickets credited
//   // (won on the machines, tap-to-add) AND tickets redeemed (spent at
//   // the prize counter). For every redeem row, resolves referenceId
//   // ("redemption-{id}") back to the real RedemptionItem rows, the
//   // same "follow the reference back to a real row" technique
//   // getLostCardReport already uses for feeTransactionId - so this
//   // shows the ACTUAL prizes given out, not just a ticket count.
//   async getTokenRedeemReport(
//     creator: CreatorContext,
//     query: TokenRedeemReportQuery,
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );

//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 50;

//     const where: any = {
//       type:
//         query.direction === "credit"
//           ? "ticket_credit"
//           : query.direction === "redeem"
//             ? "ticket_redeem"
//             : { [Op.in]: ["ticket_credit", "ticket_redeem"] },
//       createdAt: { [Op.between]: [startDate, endDate] },
//     };
//     if (locationFilter) where.locationId = locationFilter;

//     const [rows, total] = await Promise.all([
//       walletTransactionRepository.findForReport(
//         creator.tenantId,
//         where,
//         pageSize,
//         (page - 1) * pageSize,
//       ),
//       walletTransactionRepository.countForReport(creator.tenantId, where),
//     ]);

//     const cardIds = [...new Set(rows.map((r) => r.cardId))];
//     const cards = cardIds.length
//       ? await Card.findAll({ where: { id: cardIds } })
//       : [];
//     const cardMap = new Map(cards.map((c) => [c.id, c]));

//     const customerIds = [
//       ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
//     ] as string[];
//     const customers = customerIds.length
//       ? await Customer.findAll({ where: { id: customerIds } })
//       : [];
//     const customerMap = new Map(customers.map((c) => [c.id, c]));

//     const locationIds = [...new Set(rows.map((r) => r.locationId))];
//     const locations = await Promise.all(
//       locationIds.map((id) =>
//         locationRepository.findByIdForTenant(creator.tenantId, id),
//       ),
//     );
//     const locationMap = new Map(
//       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
//     );

//     const staffIds = [
//       ...new Set(rows.map((r) => r.cashierId).filter(Boolean)),
//     ] as string[];
//     const users = staffIds.length
//       ? await User.findAll({ where: { id: staffIds } })
//       : [];
//     const userMap = new Map(users.map((u) => [u.id, u.name]));

//     const redemptionIds = rows
//       .filter((r) => r.type === "ticket_redeem")
//       .map((r) => r.referenceId.replace("redemption-", ""));
//     const redemptionItems = redemptionIds.length
//       ? await RedemptionItem.findAll({
//           where: { redemptionId: { [Op.in]: redemptionIds } },
//         })
//       : [];
//     const itemsByRedemptionId = new Map<string, any[]>();
//     for (const item of redemptionItems as any[]) {
//       const list = itemsByRedemptionId.get(item.redemptionId) ?? [];
//       list.push(item);
//       itemsByRedemptionId.set(item.redemptionId, list);
//     }

//     const detailedRows = rows.map((r) => {
//       const card = cardMap.get(r.cardId);
//       const customer = card?.customerId
//         ? customerMap.get(card.customerId)
//         : null;
//       const redemptionId =
//         r.type === "ticket_redeem"
//           ? r.referenceId.replace("redemption-", "")
//           : null;
//       const prizes = redemptionId
//         ? (itemsByRedemptionId.get(redemptionId) ?? []).map((i: any) => ({
//             prizeName: i.prizeName,
//             qty: i.qty,
//             ticketCost: i.ticketCost,
//           }))
//         : [];

//       return {
//         id: r.id,
//         createdAt: r.createdAt,
//         type: r.type,
//         amountTickets: r.amountTickets,
//         balanceAfterTickets: r.balanceAfterTickets,
//         customerId: customer?.id ?? null,
//         customerName: customer?.name ?? "—",
//         customerPhone: customer?.phone ?? "—",
//         cardId: card?.id ?? null,
//         rfidUid: card?.rfidUid ?? "—",
//         locationName: locationMap.get(r.locationId) ?? "—",
//         staffName: r.cashierId
//           ? (userMap.get(r.cashierId) ?? "Unknown")
//           : "System",
//         prizes,
//       };
//     });

//     const allMatching = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );
//     const totalCredited = allMatching
//       .filter((r) => r.type === "ticket_credit")
//       .reduce((sum, r) => sum + r.amountTickets, 0);
//     const totalRedeemed = allMatching
//       .filter((r) => r.type === "ticket_redeem")
//       .reduce((sum, r) => sum + r.amountTickets, 0);

//     return {
//       summary: {
//         totalCredited,
//         totalRedeemed,
//         netTickets: totalCredited - totalRedeemed,
//         transactionCount: allMatching.length,
//       },
//       transactions: detailedRows,
//       pagination: { page, pageSize, total },
//     };
//   }

//   // NEW - shows BOTH halves of direct selling in one report: a prize
//   // handed over for cash instead of tickets, and a plain inventory
//   // item sold outright. Summary breaks revenue down by which of the
//   // two it actually came from, since that's what tells a manager
//   // whether this feature is mostly saving lost redemption sales,
//   // mostly moving inventory, or a genuine mix.
//   async getDirectSaleReport(
//     creator: CreatorContext,
//     query: DirectSaleReportQuery,
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );

//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 50;

//     const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
//     if (locationFilter) where.locationId = locationFilter;
//     if (query.paymentMode) where.paymentMode = query.paymentMode;

//     const itemInclude: any = { model: DirectSaleItem };
//     if (query.source === "prize") {
//       itemInclude.where = { prizeId: { [Op.ne]: null } };
//       itemInclude.required = true;
//     } else if (query.source === "inventory") {
//       itemInclude.where = { inventoryItemId: { [Op.ne]: null } };
//       itemInclude.required = true;
//     }

//     const [rows, total] = await Promise.all([
//       // FIXED - same typing gap as the count() call below: distinct
//       // is a valid Sequelize findAll() option at runtime, but this
//       // model's generated FindOptions type doesn't include it either.
//       DirectSale.findAll({
//         where,
//         include: [itemInclude],
//         order: [["createdAt", "DESC"]],
//         limit: pageSize,
//         offset: (page - 1) * pageSize,
//         distinct: true,
//       } as any),
//       // FIXED - distinct/col are valid Sequelize count() options at
//       // runtime, but this model's generated TypeScript typings
//       // (InferAttributes-based) don't include them in the count-
//       // specific options type, causing a compile error. Same "cast
//       // past a typing gap Sequelize itself doesn't fully cover"
//       // pattern already used elsewhere in this codebase.
//       DirectSale.count({
//         where,
//         include: query.source ? [{ ...itemInclude, attributes: [] }] : [],
//         distinct: true,
//         col: "id",
//       } as any),
//     ]);

//     const customerIds = [
//       ...new Set(rows.map((r: any) => r.customerId).filter(Boolean)),
//     ] as string[];
//     const customers = customerIds.length
//       ? await Customer.findAll({ where: { id: customerIds } })
//       : [];
//     const customerMap = new Map(customers.map((c) => [c.id, c]));

//     const cashierIds = [
//       ...new Set(rows.map((r: any) => r.cashierId)),
//     ] as string[];
//     const users = cashierIds.length
//       ? await User.findAll({ where: { id: cashierIds } })
//       : [];
//     const userMap = new Map(users.map((u) => [u.id, u.name]));

//     const locationIds = [...new Set(rows.map((r: any) => r.locationId))];
//     const locations = await Promise.all(
//       locationIds.map((id) =>
//         locationRepository.findByIdForTenant(creator.tenantId, id),
//       ),
//     );
//     const locationMap = new Map(
//       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
//     );

//     const detailedRows = rows.map((r: any) => {
//       const customer = r.customerId ? customerMap.get(r.customerId) : null;
//       const items = (r.DirectSaleItems ?? []).map((i: any) => ({
//         itemName: i.itemName,
//         source: i.prizeId ? "prize" : "inventory",
//         qty: i.qty,
//         unitPrice: i.unitPrice,
//         lineTotal: i.lineTotal,
//       }));
//       return {
//         id: r.id,
//         createdAt: r.createdAt,
//         totalAmount: r.totalAmount,
//         paymentMode: r.paymentMode,
//         // Set only when the mode was corrected after the sale.
//         originalPaymentMode: r.originalPaymentMode ?? null,
//         paymentModeEditedAt: r.paymentModeEditedAt ?? null,
//         paymentModeEditReason: r.paymentModeEditReason ?? null,
//         locationId: r.locationId,
//         receiptNumber: r.receiptNumber,
//         notes: r.notes,
//         customerId: r.customerId,
//         customerName: customer?.name ?? null,
//         customerPhone: customer?.phone ?? null,
//         locationName: locationMap.get(r.locationId) ?? "—",
//         cashierName: userMap.get(r.cashierId) ?? "Unknown",
//         items,
//       };
//     });

//     const allMatching = await DirectSale.findAll({
//       where,
//       include: [
//         query.source
//           ? { model: DirectSaleItem, where: itemInclude.where, required: true }
//           : { model: DirectSaleItem },
//       ],
//     });

//     let prizeRevenue = 0;
//     let inventoryRevenue = 0;
//     for (const sale of allMatching as any[]) {
//       for (const item of sale.DirectSaleItems ?? []) {
//         const lineTotal = parseFloat(item.lineTotal);
//         if (item.prizeId) prizeRevenue += lineTotal;
//         else inventoryRevenue += lineTotal;
//       }
//     }
//     const totalRevenue = allMatching.reduce(
//       (sum, r: any) => sum + parseFloat(r.totalAmount),
//       0,
//     );

//     return {
//       summary: {
//         saleCount: allMatching.length,
//         totalRevenue: totalRevenue.toFixed(2),
//         prizeRevenue: prizeRevenue.toFixed(2),
//         inventoryRevenue: inventoryRevenue.toFixed(2),
//         averageSale:
//           allMatching.length > 0
//             ? (totalRevenue / allMatching.length).toFixed(2)
//             : "0.00",
//       },
//       sales: detailedRows,
//       pagination: { page, pageSize, total },
//     };
//   }
//   // NEW - Card Reversal Report. Every transaction that has EVER been
//   // reversed, filtered by when the reversal itself happened
//   // (reversedAt), not when the original transaction happened - this
//   // is an audit trail of reversal ACTIVITY in the selected range, not
//   // "transactions from this range that later got reversed." Reuses
//   // walletTransactionRepository's generic report helpers, same as
//   // getPaymentReport above.
//   async getCardReversalReport(
//     creator: CreatorContext,
//     query: CardReversalReportQuery,
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );

//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 50;

//     const where: any = {
//       isReversed: true,
//       reversedAt: { [Op.between]: [startDate, endDate] },
//     };
//     if (locationFilter) where.locationId = locationFilter;
//     if (query.reason) where.reversalReason = query.reason;
//     if (query.reversedBy) where.reversedBy = query.reversedBy;

//     const [rows, total] = await Promise.all([
//       walletTransactionRepository.findForReport(
//         creator.tenantId,
//         where,
//         pageSize,
//         (page - 1) * pageSize,
//       ),
//       walletTransactionRepository.countForReport(creator.tenantId, where),
//     ]);

//     const cardIds = [...new Set(rows.map((r) => r.cardId))];
//     const cards = cardIds.length
//       ? await Card.findAll({ where: { id: cardIds } })
//       : [];
//     const cardMap = new Map(cards.map((c) => [c.id, c]));

//     const customerIds = [
//       ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
//     ] as string[];
//     const customers = customerIds.length
//       ? await Customer.findAll({ where: { id: customerIds } })
//       : [];
//     const customerMap = new Map(customers.map((c) => [c.id, c]));

//     const deviceIds = [
//       ...new Set(rows.map((r: any) => r.deviceId).filter(Boolean)),
//     ] as string[];
//     const devices = deviceIds.length
//       ? await Device.findAll({
//           where: { id: deviceIds },
//           attributes: ["id", "name", "machineNo"],
//         })
//       : [];
//     const deviceMap = new Map(devices.map((d) => [d.id, d]));

//     const reversedByIds = [
//       ...new Set(rows.map((r: any) => r.reversedBy).filter(Boolean)),
//     ] as string[];
//     const users = reversedByIds.length
//       ? await User.findAll({ where: { id: reversedByIds } })
//       : [];
//     const userMap = new Map(users.map((u) => [u.id, u.name]));

//     const locationIds = [...new Set(rows.map((r) => r.locationId))];
//     const locations = await Promise.all(
//       locationIds.map((id) =>
//         locationRepository.findByIdForTenant(creator.tenantId, id),
//       ),
//     );
//     const locationMap = new Map(
//       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
//     );

//     const detailedRows = rows.map((r: any) => {
//       const card = cardMap.get(r.cardId);
//       const customer = card?.customerId
//         ? customerMap.get(card.customerId)
//         : null;
//       const device = r.deviceId ? deviceMap.get(r.deviceId) : null;
//       return {
//         id: r.id,
//         originalType: r.type,
//         createdAt: r.createdAt,
//         finalAmount: r.finalAmount,
//         amountMain: r.amountMain,
//         amountBonus: r.amountBonus,
//         amountTickets: r.amountTickets,
//         cardRfid: card?.rfidUid ?? "—",
//         customerName: customer?.name ?? "Unknown",
//         customerPhone: customer?.phone ?? "—",
//         deviceName: device?.name ?? null,
//         machineNo: device?.machineNo ?? null,
//         locationName: locationMap.get(r.locationId) ?? "—",
//         reversalReason: r.reversalReason,
//         reversalRemarks: r.reversalRemarks,
//         reversedAt: r.reversedAt,
//         reversedByName: r.reversedBy
//           ? (userMap.get(r.reversedBy) ?? "Unknown")
//           : "Unknown",
//       };
//     });

//     // Summary reflects the FULL filtered range, same pattern every
//     // other report in this file follows.
//     const allMatching = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );
//     const byReason: Record<string, number> = {
//       wrong_package: 0,
//       cashier_error: 0,
//       customer_changed_mind: 0,
//       duplicate_charge: 0,
//       other: 0,
//     };
//     let totalAmountReversed = 0;
//     const byStaffCount = new Map<string, number>();
//     for (const t of allMatching as any[]) {
//       const reason = t.reversalReason ?? "other";
//       byReason[reason] = (byReason[reason] ?? 0) + 1;
//       totalAmountReversed += parseFloat(t.finalAmount || "0");
//       if (t.reversedBy) {
//         byStaffCount.set(
//           t.reversedBy,
//           (byStaffCount.get(t.reversedBy) ?? 0) + 1,
//         );
//       }
//     }
//     const staffIdsForSummary = [...byStaffCount.keys()];
//     const staffUsers = staffIdsForSummary.length
//       ? await User.findAll({ where: { id: staffIdsForSummary } })
//       : [];
//     const staffNameMap = new Map(staffUsers.map((u) => [u.id, u.name]));
//     const byStaff = [...byStaffCount.entries()]
//       .map(([id, count]) => ({
//         staffId: id,
//         staffName: staffNameMap.get(id) ?? "Unknown",
//         count,
//       }))
//       .sort((a, b) => b.count - a.count);

//     return {
//       summary: {
//         totalReversals: allMatching.length,
//         totalAmountReversed: totalAmountReversed.toFixed(2),
//         byReason,
//         byStaff,
//       },
//       reversals: detailedRows,
//       pagination: { page, pageSize, total },
//     };
//   }
//   // NEW - VIP Customer Report. Every customer currently flagged
//   // isVip: true (set by evaluateVipStatusWithinTransaction whenever a
//   // single recharge crosses the branch's vipThreshold), with their
//   // spending pattern over the selected date range. Location scoping
//   // filters WHICH customers show up (their registered branch), not
//   // which transactions count - a VIP customer's activity across any
//   // branch they've played at still shows in their own row.
//   async getVipCustomerReport(
//     creator: CreatorContext,
//     query: VipCustomerReportQuery,
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );
//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 25;

//     const customerWhere: any = { tenantId: creator.tenantId, isVip: true };
//     if (locationFilter) customerWhere.locationId = { [Op.in]: locationFilter };

//     let vipCustomers = await Customer.findAll({ where: customerWhere });

//     if (query.search) {
//       const term = query.search.toLowerCase();
//       vipCustomers = vipCustomers.filter(
//         (c) =>
//           (c.name ?? "").toLowerCase().includes(term) ||
//           (c.phone ?? "").includes(term),
//       );
//     }

//     const total = vipCustomers.length;
//     if (total === 0) {
//       return {
//         summary: {
//           totalVipCustomers: 0,
//           totalRechargedInRange: "0.00",
//           totalSpentInRange: "0.00",
//         },
//         customers: [],
//         pagination: { page, pageSize, total: 0 },
//       };
//     }

//     const sorted = [...vipCustomers].sort((a, b) =>
//       (a.name ?? "").localeCompare(b.name ?? ""),
//     );
//     const pageCustomers = sorted.slice((page - 1) * pageSize, page * pageSize);
//     const pageCustomerIds = pageCustomers.map((c) => c.id);

//     const cards = await Card.findAll({
//       where: { customerId: { [Op.in]: pageCustomerIds } },
//     });
//     const cardIds = cards.map((c) => c.id);
//     const cardsByCustomer = new Map<string, any[]>();
//     for (const c of cards) {
//       if (!c.customerId) continue;
//       const list = cardsByCustomer.get(c.customerId) ?? [];
//       list.push(c);
//       cardsByCustomer.set(c.customerId, list);
//     }

//     const txWhere: any = {
//       cardId: { [Op.in]: cardIds },
//       createdAt: { [Op.between]: [startDate, endDate] },
//     };
//     const txs = cardIds.length
//       ? await walletTransactionRepository.findAllForReport(
//           creator.tenantId,
//           txWhere,
//         )
//       : [];
//     const txsByCard = new Map<string, any[]>();
//     for (const t of txs) {
//       const list = txsByCard.get(t.cardId) ?? [];
//       list.push(t);
//       txsByCard.set(t.cardId, list);
//     }

//     const locationIds = [
//       ...new Set(pageCustomers.map((c) => c.locationId).filter(Boolean)),
//     ] as string[];
//     const locations = await Promise.all(
//       locationIds.map((id) =>
//         locationRepository.findByIdForTenant(creator.tenantId, id),
//       ),
//     );
//     const locationMap = new Map(
//       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
//     );

//     let summaryRecharged = 0;
//     let summarySpent = 0;

//     const customersResult = pageCustomers
//       .map((c) => {
//         const myCards = cardsByCustomer.get(c.id) ?? [];
//         const activeCard =
//           myCards.find((cc) => cc.status === "active") ??
//           myCards[myCards.length - 1];

//         let recharged = 0;
//         let spent = 0;
//         let lastActivityAt: Date | null = null;
//         for (const card of myCards) {
//           const cardTxs = txsByCard.get(card.id) ?? [];
//           for (const t of cardTxs) {
//             const amt = parseFloat(t.finalAmount || "0");
//             if (t.type === "recharge") recharged += amt;
//             else if (t.type === "deduct") spent += amt;
//             if (
//               !lastActivityAt ||
//               new Date(t.createdAt) > new Date(lastActivityAt)
//             ) {
//               lastActivityAt = t.createdAt;
//             }
//           }
//         }
//         summaryRecharged += recharged;
//         summarySpent += spent;

//         return {
//           customerId: c.id,
//           customerName: c.name,
//           customerPhone: c.phone,
//           locationName: c.locationId
//             ? (locationMap.get(c.locationId) ?? "—")
//             : "—",
//           cardRfid: activeCard?.rfidUid ?? "—",
//           currentMainBalance: activeCard?.mainBalance ?? "0.00",
//           currentBonusBalance: activeCard?.bonusBalance ?? "0.00",
//           currentTicketBalance: activeCard?.ticketBalance ?? 0,
//           totalRechargedInRange: recharged.toFixed(2),
//           totalSpentInRange: spent.toFixed(2),
//           lastActivityAt,
//         };
//       })
//       .sort(
//         (a, b) => Number(b.totalSpentInRange) - Number(a.totalSpentInRange),
//       );

//     return {
//       summary: {
//         totalVipCustomers: total,
//         totalRechargedInRange: summaryRecharged.toFixed(2),
//         totalSpentInRange: summarySpent.toFixed(2),
//       },
//       customers: customersResult,
//       pagination: { page, pageSize, total },
//     };
//   }
//   // NEW - Peak Hours Report. Groups every paid play by the hour of
//   // day it happened in, answering "when is the floor busiest" for
//   // staffing decisions. Scoped to type: "deduct" only (a play), not
//   // recharges/reversals - "when are people playing" is a different
//   // question from "when do we collect payments."
//   async getPeakHoursReport(
//     creator: CreatorContext,
//     query: { startDate: string; endDate: string; locationId?: string },
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );
//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);

//     const where: any = {
//       type: "deduct",
//       createdAt: { [Op.between]: [startDate, endDate] },
//     };
//     if (locationFilter) where.locationId = locationFilter;

//     const txs = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );

//     // 24 buckets, one per hour of day (0-23), aggregated across every
//     // day in the range - "6 PM is busy" regardless of which specific
//     // date it fell on.
//     const hourly = Array.from({ length: 24 }, (_, hour) => ({
//       hour,
//       totalPlays: 0,
//       totalRevenue: 0,
//     }));

//     for (const t of txs as any[]) {
//       // FIXED - was `new Date(t.createdAt).getHours()`, which reads
//       // the hour in the SERVER's own timezone (UTC on Railway), not
//       // IST - a 9 PM IST sale was bucketed as 3 PM, and anything in
//       // the first ~5.5 hours of the IST day rolled onto the wrong
//       // hour-of-day bucket entirely. istHour (date.util.ts) is the
//       // correct, IST-aware equivalent.
//       const hour = istHour(new Date(t.createdAt));
//       hourly[hour].totalPlays += 1;
//       hourly[hour].totalRevenue += parseFloat(t.finalAmount || "0");
//     }

//     const formatted = hourly.map((h) => ({
//       hour: h.hour,
//       label: this.formatHourLabel(h.hour),
//       totalPlays: h.totalPlays,
//       totalRevenue: Number(h.totalRevenue.toFixed(2)),
//     }));

//     const peakHour = [...formatted].sort(
//       (a, b) => b.totalPlays - a.totalPlays,
//     )[0];

//     // Also break down by day-of-week (0=Sunday...6=Saturday) - useful
//     // for "are weekends busier than weekdays" at a glance, without a
//     // separate endpoint.
//     const dayOfWeek = Array.from({ length: 7 }, (_, day) => ({
//       day,
//       label: [
//         "Sunday",
//         "Monday",
//         "Tuesday",
//         "Wednesday",
//         "Thursday",
//         "Friday",
//         "Saturday",
//       ][day],
//       totalPlays: 0,
//       totalRevenue: 0,
//     }));
//     for (const t of txs as any[]) {
//       // FIXED - was `new Date(t.createdAt).getDay()`, same UTC-vs-IST
//       // bug as the hourly bucketing above: a 1 AM IST Tuesday
//       // transaction is 7:30 PM UTC Monday, so getDay() was silently
//       // attributing early-morning sales to the PREVIOUS calendar day.
//       const day = istDayOfWeek(new Date(t.createdAt));
//       dayOfWeek[day].totalPlays += 1;
//       dayOfWeek[day].totalRevenue += parseFloat(t.finalAmount || "0");
//     }
//     const dayOfWeekFormatted = dayOfWeek.map((d) => ({
//       ...d,
//       totalRevenue: Number(d.totalRevenue.toFixed(2)),
//     }));

//     return {
//       summary: {
//         totalPlays: txs.length,
//         totalRevenue: Number(
//           (txs as any[])
//             .reduce((sum, t) => sum + parseFloat(t.finalAmount || "0"), 0)
//             .toFixed(2),
//         ),
//         peakHour: peakHour
//           ? { label: peakHour.label, totalPlays: peakHour.totalPlays }
//           : null,
//       },
//       hourly: formatted,
//       dayOfWeek: dayOfWeekFormatted,
//     };
//   }

//   private formatHourLabel(hour: number): string {
//     const period = hour < 12 ? "AM" : "PM";
//     const display = hour % 12 === 0 ? 12 : hour % 12;
//     return `${display} ${period}`;
//   }
//   // NEW - Staff Performance Report. Aggregates every staff-initiated
//   // transaction (cashierId present - excludes system-generated
//   // "deduct" rows from device taps, which have no cashier) by who
//   // processed it. Pagination is over the STAFF list, not raw
//   // transactions - same reasoning as Game Report's per-device
//   // pagination: the aggregated array is bounded by staff count (tens,
//   // not thousands), so slicing in memory after one query is both
//   // correct and cheap.
//   async getStaffPerformanceReport(
//     creator: CreatorContext,
//     query: StaffPerformanceReportQuery,
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );
//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 25;

//     const emptyResult = {
//       summary: { totalStaff: 0, totalCollection: "0.00", totalTransactions: 0 },
//       staff: [] as any[],
//       pagination: { total: 0, page, pageSize, totalPages: 1 },
//     };

//     const where: any = {
//       cashierId: { [Op.ne]: null },
//       createdAt: { [Op.between]: [startDate, endDate] },
//     };
//     if (locationFilter) where.locationId = locationFilter;

//     const txs = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );

//     // Separately fetch reversals PERFORMED by staff in this range -
//     // a different action (reversedBy) from the transactions above
//     // (cashierId), so it needs its own query rather than being
//     // folded into the same where clause.
//     const reversalWhere: any = {
//       isReversed: true,
//       reversedBy: { [Op.ne]: null },
//       reversedAt: { [Op.between]: [startDate, endDate] },
//     };
//     if (locationFilter) reversalWhere.locationId = locationFilter;
//     const reversalTxs = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       reversalWhere,
//     );

//     if (txs.length === 0 && reversalTxs.length === 0) return emptyResult;

//     const groups = new Map<string, any>();
//     const ensureGroup = (staffId: string, fallbackDate: Date) => {
//       if (!groups.has(staffId)) {
//         groups.set(staffId, {
//           staffId,
//           transactionCount: 0,
//           totalCollection: 0,
//           rechargeCount: 0,
//           rechargeAmount: 0,
//           reissueCount: 0,
//           reissueFeeAmount: 0,
//           ticketsAdded: 0,
//           reversalsPerformed: 0,
//           lastActivityAt: fallbackDate,
//         });
//       }
//       return groups.get(staffId);
//     };

//     for (const t of txs as any[]) {
//       const g = ensureGroup(t.cashierId, t.createdAt);
//       g.transactionCount += 1;
//       const amt = parseFloat(t.finalAmount || "0");
//       if (new Date(t.createdAt) > new Date(g.lastActivityAt)) {
//         g.lastActivityAt = t.createdAt;
//       }
//       if (t.type === "recharge") {
//         g.rechargeCount += 1;
//         g.rechargeAmount += amt;
//         g.totalCollection += amt;
//       } else if (t.type === "reissue_fee") {
//         g.reissueCount += 1;
//         g.reissueFeeAmount += amt;
//         g.totalCollection += amt;
//       } else if (t.type === "ticket_credit") {
//         g.ticketsAdded += t.amountTickets || 0;
//       }
//     }

//     for (const t of reversalTxs as any[]) {
//       const g = ensureGroup(t.reversedBy, t.reversedAt);
//       g.reversalsPerformed += 1;
//       if (new Date(t.reversedAt) > new Date(g.lastActivityAt)) {
//         g.lastActivityAt = t.reversedAt;
//       }
//     }

//     const staffIds = [...groups.keys()];
//     const users = staffIds.length
//       ? await User.findAll({ where: { id: staffIds } })
//       : [];
//     const userMap = new Map(users.map((u) => [u.id, u.name]));

//     const allStaff = [...groups.values()]
//       .map((g) => ({
//         staffId: g.staffId,
//         staffName: userMap.get(g.staffId) ?? "Unknown",
//         transactionCount: g.transactionCount,
//         totalCollection: Number(g.totalCollection.toFixed(2)),
//         rechargeCount: g.rechargeCount,
//         rechargeAmount: Number(g.rechargeAmount.toFixed(2)),
//         reissueCount: g.reissueCount,
//         reissueFeeAmount: Number(g.reissueFeeAmount.toFixed(2)),
//         ticketsAdded: g.ticketsAdded,
//         reversalsPerformed: g.reversalsPerformed,
//         lastActivityAt: g.lastActivityAt,
//       }))
//       .sort((a, b) => b.totalCollection - a.totalCollection);

//     const total = allStaff.length;
//     const totalPages = Math.max(1, Math.ceil(total / pageSize));
//     const staff = allStaff.slice((page - 1) * pageSize, page * pageSize);

//     return {
//       summary: {
//         totalStaff: allStaff.length,
//         totalCollection: allStaff
//           .reduce((sum, s) => sum + s.totalCollection, 0)
//           .toFixed(2),
//         totalTransactions: allStaff.reduce(
//           (sum, s) => sum + s.transactionCount,
//           0,
//         ),
//       },
//       staff,
//       pagination: { total, page, pageSize, totalPages },
//     };
//   }

//   // NEW - Branch Comparison Report. Every branch the caller can see
//   // (all branches tenant-wide for tenant_super_admin, only their
//   // assigned branches for location_admin), WITH zero-activity
//   // branches still included - a branch that genuinely had no plays
//   // this range is itself a useful signal, not something to silently
//   // omit from the comparison. Pagination is over the branch list,
//   // which for any real tenant is small (tens at most).
//   async getBranchComparisonReport(
//     creator: CreatorContext,
//     query: BranchComparisonReportQuery,
//   ) {
//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 25;

//     const locationWhere: any = { tenantId: creator.tenantId };
//     if (creator.role !== "tenant_super_admin") {
//       locationWhere.id = { [Op.in]: creator.locationIds };
//     }
//     const allLocations = await Location.findAll({ where: locationWhere });

//     if (allLocations.length === 0) {
//       return {
//         summary: { totalBranches: 0, totalRevenue: "0.00", totalPlays: 0 },
//         branches: [],
//         pagination: { total: 0, page, pageSize, totalPages: 1 },
//       };
//     }

//     const locationIds = allLocations.map((l) => l.id);
//     const where: any = {
//       locationId: { [Op.in]: locationIds },
//       createdAt: { [Op.between]: [startDate, endDate] },
//     };
//     const txs = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );

//     const stats = new Map<
//       string,
//       {
//         totalPlays: number;
//         totalRevenue: number;
//         totalRecharged: number;
//         uniqueCustomers: Set<string>;
//       }
//     >();
//     for (const loc of allLocations) {
//       stats.set(loc.id, {
//         totalPlays: 0,
//         totalRevenue: 0,
//         totalRecharged: 0,
//         uniqueCustomers: new Set(),
//       });
//     }
//     for (const t of txs as any[]) {
//       const s = stats.get(t.locationId);
//       if (!s) continue;
//       const amt = parseFloat(t.finalAmount || "0");
//       if (t.type === "deduct") {
//         s.totalPlays += 1;
//         s.totalRevenue += amt;
//         s.uniqueCustomers.add(t.cardId);
//       } else if (t.type === "recharge") {
//         s.totalRecharged += amt;
//       }
//     }

//     const allBranches = allLocations
//       .map((loc) => {
//         const s = stats.get(loc.id)!;
//         return {
//           locationId: loc.id,
//           locationName: loc.name,
//           totalPlays: s.totalPlays,
//           totalRevenue: Number(s.totalRevenue.toFixed(2)),
//           totalRecharged: Number(s.totalRecharged.toFixed(2)),
//           uniqueCustomers: s.uniqueCustomers.size,
//         };
//       })
//       .sort((a, b) => b.totalRevenue - a.totalRevenue);

//     const total = allBranches.length;
//     const totalPages = Math.max(1, Math.ceil(total / pageSize));
//     const branches = allBranches.slice((page - 1) * pageSize, page * pageSize);

//     return {
//       summary: {
//         totalBranches: allBranches.length,
//         totalRevenue: allBranches
//           .reduce((sum, b) => sum + b.totalRevenue, 0)
//           .toFixed(2),
//         totalPlays: allBranches.reduce((sum, b) => sum + b.totalPlays, 0),
//       },
//       branches,
//       pagination: { total, page, pageSize, totalPages },
//     };
//   }

//   // NEW - New vs Returning Customer Report. "New" means the
//   // customer's OWN account was created within the selected date
//   // range (Customer.createdAt) - not their first transaction, since
//   // a customer can be registered without immediately playing.
//   // "Returning" means they transacted in this range but their
//   // account predates it. This deliberately does NOT require a
//   // transaction to count as "new" - a walk-in who registers but
//   // hasn't recharged yet is still a genuinely new customer for
//   // growth-tracking purposes.
//   async getNewVsReturningReport(
//     creator: CreatorContext,
//     query: NewVsReturningReportQuery,
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );
//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 25;

//     const customerWhere: any = { tenantId: creator.tenantId };
//     if (locationFilter) {
//       customerWhere.locationId = Array.isArray(locationFilter)
//         ? { [Op.in]: locationFilter }
//         : locationFilter;
//     }

//     const newCustomerWhere: any = {
//       ...customerWhere,
//       createdAt: { [Op.between]: [startDate, endDate] },
//     };
//     const newCustomers = await Customer.findAll({ where: newCustomerWhere });
//     const newCustomerIds = new Set(newCustomers.map((c) => c.id));

//     // Returning = transacted in range AND their account predates
//     // the range start. Found via transactions (not a customer-table
//     // date filter), since "returning" is inherently about ACTIVITY,
//     // not registration.
//     const txWhere: any = { createdAt: { [Op.between]: [startDate, endDate] } };
//     if (locationFilter) txWhere.locationId = locationFilter;
//     const txs = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       txWhere,
//     );

//     const cardIds = [...new Set(txs.map((t) => t.cardId))];
//     const cards = cardIds.length
//       ? await Card.findAll({ where: { id: cardIds } })
//       : [];
//     const cardMap = new Map(cards.map((c) => [c.id, c]));

//     const activeCustomerIds = new Set<string>();
//     for (const t of txs) {
//       const card = cardMap.get(t.cardId);
//       if (card?.customerId) activeCustomerIds.add(card.customerId);
//     }

//     const returningCustomerIds = [...activeCustomerIds].filter(
//       (id) => !newCustomerIds.has(id),
//     );
//     const returningCustomers = returningCustomerIds.length
//       ? await Customer.findAll({ where: { id: returningCustomerIds } })
//       : [];

//     // Per-customer transaction totals, needed for both segments'
//     // detail rows.
//     const spendByCustomer = new Map<
//       string,
//       { recharged: number; spent: number; lastActivityAt: Date }
//     >();
//     for (const t of txs) {
//       const card = cardMap.get(t.cardId);
//       if (!card?.customerId) continue;
//       if (!spendByCustomer.has(card.customerId)) {
//         spendByCustomer.set(card.customerId, {
//           recharged: 0,
//           spent: 0,
//           lastActivityAt: t.createdAt,
//         });
//       }
//       const s = spendByCustomer.get(card.customerId)!;
//       const amt = parseFloat(t.finalAmount || "0");
//       if (t.type === "recharge") s.recharged += amt;
//       else if (t.type === "deduct") s.spent += amt;
//       if (new Date(t.createdAt) > new Date(s.lastActivityAt)) {
//         s.lastActivityAt = t.createdAt;
//       }
//     }

//     const buildRow = (c: any, segment: "new" | "returning") => {
//       const s = spendByCustomer.get(c.id);
//       return {
//         customerId: c.id,
//         customerName: c.name,
//         customerPhone: c.phone,
//         segment,
//         registeredAt: c.createdAt,
//         totalRecharged: (s?.recharged ?? 0).toFixed(2),
//         totalSpent: (s?.spent ?? 0).toFixed(2),
//         lastActivityAt: s?.lastActivityAt ?? null,
//       };
//     };

//     let allRows = [
//       ...newCustomers.map((c) => buildRow(c, "new")),
//       ...returningCustomers.map((c) => buildRow(c, "returning")),
//     ];

//     if (query.segment) {
//       allRows = allRows.filter((r) => r.segment === query.segment);
//     }
//     allRows.sort(
//       (a, b) =>
//         new Date(b.lastActivityAt ?? b.registeredAt).getTime() -
//         new Date(a.lastActivityAt ?? a.registeredAt).getTime(),
//     );

//     const total = allRows.length;
//     const totalPages = Math.max(1, Math.ceil(total / pageSize));
//     const customers = allRows.slice((page - 1) * pageSize, page * pageSize);

//     return {
//       summary: {
//         totalNew: newCustomers.length,
//         totalReturning: returningCustomers.length,
//         newCustomerRevenue: newCustomers
//           .reduce((sum, c) => sum + (spendByCustomer.get(c.id)?.spent ?? 0), 0)
//           .toFixed(2),
//         returningCustomerRevenue: returningCustomers
//           .reduce((sum, c) => sum + (spendByCustomer.get(c.id)?.spent ?? 0), 0)
//           .toFixed(2),
//       },
//       customers,
//       pagination: { total, page, pageSize, totalPages },
//     };
//   }
// }

// export default new ReportService();

// // export default new ReportService();
// import { Op } from "sequelize";
// import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// import paymentSplitRepository from "../repositories/paymentSplit.repository";
// import cardReissueRepository from "../repositories/cardReissue.repository";
// import customerPackageRepository from "../repositories/customerPackage.repository";
// import { LocationRepository } from "../repositories/location.repository";
// import Device from "../db/models/device";
// import { istStart, istEnd, istHour, istDayOfWeek } from "../utils/date.util";
// import { getPartyCollection } from "./partyCollection.service";

// import { ForbiddenError } from "../utils/errors/app.error";
// import User from "../db/models/user";
// import Customer from "../db/models/customer";
// import Card from "../db/models/card";
// import CardResetLog from "../db/models/cardResetingLog";
// import RedemptionItem from "../db/models/redemptionItem";
// import DirectSale from "../db/models/directSale";
// import DirectSaleItem from "../db/models/directSaleItem";
// import Location from "../db/models/location";
// import {
//   PaymentReportQuery,
//   LostCardReportQuery,
//   CustomerActivityReportQuery,
//   CustomerPackageReportQuery,
//   TokenRedeemReportQuery,
//   DirectSaleReportQuery,
//   CardReversalReportQuery,
//   VipCustomerReportQuery,
//   NewVsReturningReportQuery,
//   BranchComparisonReportQuery,
//   StaffPerformanceReportQuery,
// } from "../dto/report.dto";

// const locationRepository = new LocationRepository();

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// class ReportService {
//   private resolveLocationFilter(
//     creator: CreatorContext,
//     requestedLocationId?: string,
//   ): string[] | undefined {
//     if (creator.role === "tenant_super_admin") {
//       return requestedLocationId ? [requestedLocationId] : undefined;
//     }
//     if (
//       requestedLocationId &&
//       !creator.locationIds.includes(requestedLocationId)
//     ) {
//       throw new ForbiddenError(
//         "You don't have access to that branch's reports",
//       );
//     }
//     return creator.locationIds;
//   }

//   async getPaymentReport(creator: CreatorContext, query: PaymentReportQuery) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );

//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 50;

//     const where: any = {
//       type: "recharge",
//       createdAt: { [Op.between]: [startDate, endDate] },
//     };
//     if (locationFilter) where.locationId = locationFilter;
//     if (query.paymentMode) where.paymentMode = query.paymentMode;
//     if (query.cashierId) where.cashierId = query.cashierId;
//     if (!query.includeReversed) where.isReversed = false;

//     const [rows, total] = await Promise.all([
//       walletTransactionRepository.findForReport(
//         creator.tenantId,
//         where,
//         pageSize,
//         (page - 1) * pageSize,
//       ),
//       walletTransactionRepository.countForReport(creator.tenantId, where),
//     ]);

//     // MOVED UP (was fetched further down) - the online list below needs the
//     // full result set before the card / customer lookups run.
//     const allMatching = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );
//     // NEW - online (app / Razorpay) payments: no cashier is involved, so
//     // nobody at the counter knows where this money came from. Newest first,
//     // capped so a very long range cannot make the response huge (the totals
//     // below always count every one).
//     const ONLINE_LIST_CAP = 200;
//     const onlineAll = allMatching.filter((t) => t.cashierId === null);
//     const onlineListTxs = [...onlineAll]
//       .sort(
//         (a, b) =>
//           new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
//       )
//       .slice(0, ONLINE_LIST_CAP);

//     const cashierIds = [
//       ...new Set(rows.map((r) => r.cashierId).filter(Boolean)),
//     ] as string[];
//     const reversedByIds = [
//       ...new Set(rows.map((r) => (r as any).reversedBy).filter(Boolean)),
//     ] as string[];
//     const allUserIds = [...new Set([...cashierIds, ...reversedByIds])];
//     const users = allUserIds.length
//       ? await User.findAll({ where: { id: allUserIds } })
//       : [];
//     const userMap = new Map(users.map((u) => [u.id, u.name]));

//     const locationIds = [
//       ...new Set([...rows, ...onlineListTxs].map((r) => r.locationId)),
//     ];
//     const locations = await Promise.all(
//       locationIds.map((id) =>
//         locationRepository.findByIdForTenant(creator.tenantId, id),
//       ),
//     );
//     const locationMap = new Map(
//       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
//     );

//     // NEW - which card / which customer each payment was for (display
//     // only). Wallet transaction -> card -> customer, all tenant-scoped,
//     // and a missing/unassigned card or customer just shows "—".
//     //
//     // A card's CURRENT customer is not always who paid: when a card is
//     // reset or recycled, card.customerId is cleared and the card can go
//     // to someone else. Every such reset writes a card_reset_logs row
//     // holding the customer it had until that moment, so for a payment
//     // made BEFORE a later reset, the owner at payment time is that log's
//     // previousCustomerId (the first reset after the payment); only a
//     // payment made after the card's last reset belongs to the current
//     // customer. Read-only - no schema change.
//     const cardIds = [
//       ...new Set(
//         [...rows, ...onlineListTxs].map((r) => r.cardId).filter(Boolean),
//       ),
//     ] as string[];
//     const cards = cardIds.length
//       ? await Card.findAll({
//           where: { id: cardIds, tenantId: creator.tenantId },
//         })
//       : [];
//     const cardMap = new Map(cards.map((c) => [c.id, c]));
//     const resetLogs = cardIds.length
//       ? await CardResetLog.findAll({
//           where: { cardId: cardIds, tenantId: creator.tenantId },
//           order: [["createdAt", "ASC"]],
//         })
//       : [];
//     const resetsByCard = new Map<string, CardResetLog[]>();
//     for (const log of resetLogs) {
//       const list = resetsByCard.get(log.cardId) ?? [];
//       list.push(log);
//       resetsByCard.set(log.cardId, list);
//     }
//     const ownerAt = (cardId: string, paidAt: Date): string | null => {
//       const nextReset = (resetsByCard.get(cardId) ?? []).find(
//         (l) => new Date(l.createdAt).getTime() > new Date(paidAt).getTime(),
//       );
//       if (nextReset) return nextReset.previousCustomerId;
//       return cardMap.get(cardId)?.customerId ?? null;
//     };
//     const customerIds = [
//       ...new Set(
//         [
//           ...cards.map((c) => c.customerId),
//           ...resetLogs.map((l) => l.previousCustomerId),
//         ].filter(Boolean),
//       ),
//     ] as string[];
//     const customers = customerIds.length
//       ? await Customer.findAll({
//           where: { id: customerIds, tenantId: creator.tenantId },
//         })
//       : [];
//     const customerNameMap = new Map(customers.map((c) => [c.id, c.name]));

//     const detailedRows = await Promise.all(
//       rows.map(async (r) => {
//         const splits =
//           r.paymentMode === "MIXED"
//             ? await paymentSplitRepository.findByTransaction(
//                 creator.tenantId,
//                 r.id,
//               )
//             : [];
//         const card = r.cardId ? cardMap.get(r.cardId) : undefined;
//         const ownerId = r.cardId ? ownerAt(r.cardId, r.createdAt) : null;
//         return {
//           id: r.id,
//           createdAt: r.createdAt,
//           finalAmount: r.finalAmount,
//           amountMain: r.amountMain,
//           amountBonus: r.amountBonus,
//           paymentMode: r.paymentMode,
//           isReversed: (r as any).isReversed,
//           locationName: locationMap.get(r.locationId) ?? "—",
//           customerName: ownerId ? (customerNameMap.get(ownerId) ?? "—") : "—",
//           cardRfid: card?.rfidUid ?? "—",
//           cashierName: r.cashierId
//             ? (userMap.get(r.cashierId) ?? "Unknown")
//             : "System",
//           splits: splits.map((s) => ({
//             paymentMode: s.paymentMode,
//             amount: s.amount,
//           })),
//           reversal: (r as any).isReversed
//             ? {
//                 reason: (r as any).reversalReason,
//                 remarks: (r as any).reversalRemarks,
//                 reversedAt: (r as any).reversedAt,
//                 reversedByName: (r as any).reversedBy
//                   ? (userMap.get((r as any).reversedBy) ?? "Unknown")
//                   : null,
//               }
//             : null,
//         };
//       }),
//     );

//     const byTender: Record<string, number> = { CASH: 0, CARD: 0, UPI: 0 };

//     for (const t of allMatching) {
//       if (t.paymentMode === "MIXED") {
//         const splits = await paymentSplitRepository.findByTransaction(
//           creator.tenantId,
//           t.id,
//         );
//         for (const s of splits) {
//           byTender[s.paymentMode] =
//             (byTender[s.paymentMode] ?? 0) + parseFloat(s.amount);
//         }
//       } else if (t.paymentMode) {
//         byTender[t.paymentMode] =
//           (byTender[t.paymentMode] ?? 0) + parseFloat(t.finalAmount);
//       }
//     }

//     const totalCollected = Object.values(byTender).reduce((a, b) => a + b, 0);
//     const transactionCount = allMatching.length;

//     const reversedCount = await walletTransactionRepository.countForReport(
//       creator.tenantId,
//       {
//         ...where,
//         isReversed: true,
//       },
//     );

//     // NEW - party payments (booking_payments) were never part of this
//     // report, so a day with a Rs.32,100 party showed only the card money.
//     // They are returned SEPARATELY (not mixed into the paginated card
//     // rows above, and not added into totalCollected, so every existing
//     // number keeps its meaning) and the screen shows them as their own
//     // block with a combined grand total.
//     // Same filters as the report: branch, cashier (= who took the
//     // payment) and payment mode. A "MIXED" filter can never match a party
//     // payment (they are always one mode), so it yields none.
//     const partyTenderFilter =
//       query.paymentMode === "CASH" ||
//       query.paymentMode === "CARD" ||
//       query.paymentMode === "UPI"
//         ? (query.paymentMode.toLowerCase() as "cash" | "card" | "upi")
//         : undefined;
//     const party =
//       query.paymentMode && !partyTenderFilter
//         ? null
//         : await getPartyCollection({
//             tenantId: creator.tenantId,
//             locationIds: locationFilter,
//             from: startDate,
//             to: endDate,
//             recordedBy: query.cashierId,
//             tender: partyTenderFilter,
//             withRows: true,
//           });
//     const partyTotal = party?.total ?? 0;

//     // NEW - online money per tender (online payments are always a single
//     // CARD or UPI tender, never MIXED). In-store = summary - online.
//     const onlineByTender: Record<string, number> = { CASH: 0, CARD: 0, UPI: 0 };
//     let onlineTotal = 0;
//     for (const t of onlineAll) {
//       const amt = parseFloat(t.finalAmount);
//       onlineTotal += amt;
//       if (t.paymentMode && t.paymentMode !== "MIXED") {
//         onlineByTender[t.paymentMode] =
//           (onlineByTender[t.paymentMode] ?? 0) + amt;
//       }
//     }
//     const onlinePayments = onlineListTxs.map((t) => {
//       const ownerId = t.cardId ? ownerAt(t.cardId, t.createdAt) : null;
//       const original = (t as any).originalPaymentMode as string | null;
//       return {
//         id: t.id,
//         createdAt: t.createdAt,
//         amount: t.finalAmount,
//         tender: t.paymentMode,
//         // set when staff corrected the mode afterwards (e.g. UPI -> CARD)
//         originalTender:
//           original && original !== t.paymentMode ? original : null,
//         customerName: ownerId ? (customerNameMap.get(ownerId) ?? "—") : "—",
//         cardRfid: t.cardId ? (cardMap.get(t.cardId)?.rfidUid ?? "—") : "—",
//         locationName: locationMap.get(t.locationId) ?? "—",
//         isReversed: !!(t as any).isReversed,
//       };
//     });

//     return {
//       // NEW - app / online payments, already counted inside summary.
//       online: {
//         total: onlineTotal.toFixed(2),
//         count: onlineAll.length,
//         byTender: {
//           CASH: onlineByTender.CASH.toFixed(2),
//           CARD: onlineByTender.CARD.toFixed(2),
//           UPI: onlineByTender.UPI.toFixed(2),
//         },
//         payments: onlinePayments,
//         listCapped: onlineAll.length > ONLINE_LIST_CAP,
//       },
//       party: {
//         total: partyTotal.toFixed(2),
//         count: party?.count ?? 0,
//         byTender: {
//           CASH: (party?.byTender.cash ?? 0).toFixed(2),
//           CARD: (party?.byTender.card ?? 0).toFixed(2),
//           UPI: (party?.byTender.upi ?? 0).toFixed(2),
//         },
//         reversedTotal: (party?.reversedTotal ?? 0).toFixed(2),
//         reversedCount: party?.reversedCount ?? 0,
//         // every payment in the range, newest last; voided ones flagged
//         payments: party?.rows ?? [],
//         // card money + party money, per mode and overall
//         grandTotal: (totalCollected + partyTotal).toFixed(2),
//         grandByTender: {
//           CASH: (byTender.CASH + (party?.byTender.cash ?? 0)).toFixed(2),
//           CARD: (byTender.CARD + (party?.byTender.card ?? 0)).toFixed(2),
//           UPI: (byTender.UPI + (party?.byTender.upi ?? 0)).toFixed(2),
//         },
//       },
//       summary: {
//         totalCollected: totalCollected.toFixed(2),
//         transactionCount,
//         averageTransaction:
//           transactionCount > 0
//             ? (totalCollected / transactionCount).toFixed(2)
//             : "0.00",
//         byTender: {
//           CASH: byTender.CASH.toFixed(2),
//           CARD: byTender.CARD.toFixed(2),
//           UPI: byTender.UPI.toFixed(2),
//         },
//         reversedCount,
//       },
//       transactions: detailedRows,
//       pagination: { page, pageSize, total },
//     };
//   }

//   async getLostCardReport(creator: CreatorContext, query: LostCardReportQuery) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );

//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 50;

//     const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
//     if (locationFilter) where.locationId = locationFilter;
//     if (query.reason) where.reason = query.reason;

//     const [rows, total] = await Promise.all([
//       cardReissueRepository.findForReport(
//         creator.tenantId,
//         where,
//         pageSize,
//         (page - 1) * pageSize,
//       ),
//       cardReissueRepository.countForReport(creator.tenantId, where),
//     ]);

//     const staffIds = [...new Set(rows.map((r) => r.reissuedBy))];
//     const customerIds = [...new Set(rows.map((r) => r.customerId))];
//     const [staff, customers] = await Promise.all([
//       staffIds.length
//         ? User.findAll({ where: { id: staffIds } })
//         : Promise.resolve([]),
//       customerIds.length
//         ? Customer.findAll({ where: { id: customerIds } })
//         : Promise.resolve([]),
//     ]);
//     const staffMap = new Map(staff.map((u) => [u.id, u.name]));
//     const customerMap = new Map(
//       customers.map((c) => [c.id, { name: c.name, phone: c.phone }]),
//     );

//     const locationIds = [...new Set(rows.map((r) => r.locationId))];
//     const locations = await Promise.all(
//       locationIds.map((id) =>
//         locationRepository.findByIdForTenant(creator.tenantId, id),
//       ),
//     );
//     const locationMap = new Map(
//       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
//     );

//     const feeTransactionIds = rows
//       .map((r) => r.feeTransactionId)
//       .filter(Boolean) as string[];
//     const feeTransactions = feeTransactionIds.length
//       ? await Promise.all(
//           feeTransactionIds.map((id) =>
//             walletTransactionRepository.findByIdForTenant(creator.tenantId, id),
//           ),
//         )
//       : [];
//     const feeTxMap = new Map(
//       feeTransactions.filter(Boolean).map((t) => [t!.id, t!]),
//     );

//     const detailedRows = await Promise.all(
//       rows.map(async (r) => {
//         const feeTx = r.feeTransactionId
//           ? feeTxMap.get(r.feeTransactionId)
//           : null;
//         const splits =
//           feeTx?.paymentMode === "MIXED"
//             ? await paymentSplitRepository.findByTransaction(
//                 creator.tenantId,
//                 feeTx.id,
//               )
//             : [];
//         return {
//           id: r.id,
//           createdAt: r.createdAt,
//           oldCardRfid: (r as any).oldCard?.rfidUid ?? "—",
//           newCardRfid: (r as any).newCard?.rfidUid ?? "—",
//           customerName: customerMap.get(r.customerId)?.name ?? "Unknown",
//           customerPhone: customerMap.get(r.customerId)?.phone ?? "—",
//           locationName: locationMap.get(r.locationId) ?? "—",
//           reissuedByName: staffMap.get(r.reissuedBy) ?? "Unknown",
//           reason: r.reason,
//           remarks: r.remarks,
//           feeAmount: feeTx?.finalAmount ?? "0.00",
//           feePaymentMode: feeTx?.paymentMode ?? null,
//           feeSplits: splits.map((s) => ({
//             paymentMode: s.paymentMode,
//             amount: s.amount,
//           })),
//           mainBalanceCarried: r.mainBalanceCarried,
//           bonusBalanceCarried: r.bonusBalanceCarried,
//           ticketBalanceCarried: r.ticketBalanceCarried,
//         };
//       }),
//     );

//     const allMatching = await cardReissueRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );
//     let totalFees = 0;
//     let totalBalanceProtected = 0;
//     const byReason: Record<string, number> = {
//       lost: 0,
//       damaged: 0,
//       stolen: 0,
//       other: 0,
//     };

//     for (const r of allMatching) {
//       byReason[r.reason] = (byReason[r.reason] ?? 0) + 1;
//       totalBalanceProtected +=
//         parseFloat(r.mainBalanceCarried) + parseFloat(r.bonusBalanceCarried);
//       if (r.feeTransactionId) {
//         const tx = await walletTransactionRepository.findByIdForTenant(
//           creator.tenantId,
//           r.feeTransactionId,
//         );
//         if (tx) totalFees += parseFloat(tx.finalAmount);
//       }
//     }

//     const totalReissues = allMatching.length;

//     return {
//       summary: {
//         totalReissues,
//         totalFeesCollected: totalFees.toFixed(2),
//         averageFee:
//           totalReissues > 0 ? (totalFees / totalReissues).toFixed(2) : "0.00",
//         totalBalanceProtected: totalBalanceProtected.toFixed(2),
//         byReason,
//       },
//       reissues: detailedRows,
//       pagination: { page, pageSize, total },
//     };
//   }

//   // NEW - Customer Activity / Balance Report. Grouped BY CUSTOMER (not
//   // by transaction), across ALL their transactions in the range,
//   // regardless of which card was used - a reissue mid-day shouldn't
//   // split a customer's day into two invisible halves. Pagination
//   // happens AFTER grouping, since the unit here is "a customer," not
//   // "a row."
//   // async getCustomerActivityReport(
//   //   creator: CreatorContext,
//   //   query: CustomerActivityReportQuery,
//   // ) {
//   //   const locationFilter = this.resolveLocationFilter(
//   //     creator,
//   //     query.locationId,
//   //   );
//   //   const startDate = new Date(`${query.startDate}T00:00:00`);
//   //   const endDate = new Date(`${query.endDate}T23:59:59`);
//   //   const page = query.page ?? 1;
//   //   const pageSize = query.pageSize ?? 25;

//   //   const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
//   //   if (locationFilter) where.locationId = locationFilter;

//   //   const emptyResult = {
//   //     summary: {
//   //       totalCustomers: 0,
//   //       totalRecharged: "0.00",
//   //       totalSpent: "0.00",
//   //       totalReversed: "0.00",
//   //       totalReissueFees: "0.00",
//   //     },
//   //     customers: [] as any[],
//   //     pagination: { page, pageSize, total: 0 },
//   //   };

//   //   const allTxs = await walletTransactionRepository.findAllForReport(
//   //     creator.tenantId,
//   //     where,
//   //   );
//   //   if (allTxs.length === 0) return emptyResult;

//   //   const cardIds = [...new Set(allTxs.map((t) => t.cardId))];
//   //   const cards = await Card.findAll({ where: { id: cardIds } });
//   //   const cardMap = new Map(cards.map((c) => [c.id, c]));

//   //   const customerIds = [
//   //     ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
//   //   ] as string[];
//   //   let matchedCustomers = customerIds.length
//   //     ? await Customer.findAll({ where: { id: customerIds } })
//   //     : [];
//   //   if (query.search) {
//   //     const term = query.search.toLowerCase();
//   //     matchedCustomers = matchedCustomers.filter(
//   //       (c) =>
//   //         (c.name ?? "").toLowerCase().includes(term) ||
//   //         (c.phone ?? "").includes(term),
//   //     );
//   //   }
//   //   const allowedCustomerIds = new Set(matchedCustomers.map((c) => c.id));
//   //   const customerMap = new Map(matchedCustomers.map((c) => [c.id, c]));
//   //   if (allowedCustomerIds.size === 0) return emptyResult;

//   //   const staffIds = [
//   //     ...new Set(allTxs.map((t) => t.cashierId).filter(Boolean)),
//   //   ] as string[];
//   //   const reversedByIds = [
//   //     ...new Set(allTxs.map((t) => (t as any).reversedBy).filter(Boolean)),
//   //   ] as string[];
//   //   const allUserIds = [...new Set([...staffIds, ...reversedByIds])];
//   //   const users = allUserIds.length
//   //     ? await User.findAll({ where: { id: allUserIds } })
//   //     : [];
//   //   const userMap = new Map(users.map((u) => [u.id, u.name]));

//   //   const groups = new Map<string, any>();
//   //   for (const t of allTxs) {
//   //     const card = cardMap.get(t.cardId);
//   //     if (!card || !card.customerId || !allowedCustomerIds.has(card.customerId))
//   //       continue;

//   //     if (!groups.has(card.customerId)) {
//   //       groups.set(card.customerId, {
//   //         customerId: card.customerId,
//   //         totalRecharged: 0,
//   //         totalSpent: 0,
//   //         totalReversed: 0,
//   //         totalReissueFees: 0,
//   //         ticketsWon: 0,
//   //         ticketsDeposited: 0,
//   //         transactionCount: 0,
//   //         lastActivityAt: t.createdAt,
//   //         cardsTouched: new Set<string>(),
//   //         rawTxs: [] as any[],
//   //       });
//   //     }
//   //     const g = groups.get(card.customerId);
//   //     g.transactionCount += 1;
//   //     g.cardsTouched.add(card.id);
//   //     if (new Date(t.createdAt) > new Date(g.lastActivityAt))
//   //       g.lastActivityAt = t.createdAt;

//   //     const finalAmount = parseFloat(t.finalAmount || "0");
//   //     if (t.type === "recharge") g.totalRecharged += finalAmount;
//   //     else if (t.type === "deduct") g.totalSpent += finalAmount;
//   //     else if (t.type === "reversal") g.totalReversed += finalAmount;
//   //     else if (t.type === "reissue_fee") g.totalReissueFees += finalAmount;
//   //     else if (t.type === "ticket_credit") g.ticketsWon += t.amountTickets || 0;
//   //     else if (t.type === "ticket_deposit")
//   //       g.ticketsDeposited += t.amountTickets || 0;

//   //     g.rawTxs.push(t);
//   //   }

//   //   let summaryRecharged = 0,
//   //     summarySpent = 0,
//   //     summaryReversed = 0,
//   //     summaryReissueFees = 0;
//   //   for (const g of groups.values()) {
//   //     summaryRecharged += g.totalRecharged;
//   //     summarySpent += g.totalSpent;
//   //     summaryReversed += g.totalReversed;
//   //     summaryReissueFees += g.totalReissueFees;
//   //   }

//   //   const allGroups = [...groups.values()].sort(
//   //     (a, b) =>
//   //       new Date(b.lastActivityAt).getTime() -
//   //       new Date(a.lastActivityAt).getTime(),
//   //   );
//   //   const total = allGroups.length;
//   //   const pageGroups = allGroups.slice((page - 1) * pageSize, page * pageSize);

//   //   // Splits/reversal detail only enriched for the CURRENT PAGE's
//   //   // transactions - doing this for every customer in the whole date
//   //   // range upfront would be wasteful for a busy day.
//   //   const customers = await Promise.all(
//   //     pageGroups.map(async (g) => {
//   //       const customer = customerMap.get(g.customerId);
//   //       const cardsTouched = [...g.cardsTouched]
//   //         .map((id) => cardMap.get(id))
//   //         .filter(Boolean) as any[];
//   //       const activeCard =
//   //         cardsTouched.find((c) => c.status === "active") ??
//   //         cardsTouched[cardsTouched.length - 1];

//   //       const sortedRaw = [...g.rawTxs].sort(
//   //         (a: any, b: any) =>
//   //           new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
//   //       );

//   //       const transactions = await Promise.all(
//   //         sortedRaw.map(async (t: any) => {
//   //           const card = cardMap.get(t.cardId);
//   //           const splits =
//   //             t.paymentMode === "MIXED"
//   //               ? await paymentSplitRepository.findByTransaction(
//   //                   creator.tenantId,
//   //                   t.id,
//   //                 )
//   //               : [];
//   //           return {
//   //             id: t.id,
//   //             createdAt: t.createdAt,
//   //             type: t.type,
//   //             cardRfid: card?.rfidUid ?? "—",
//   //             finalAmount: t.finalAmount,
//   //             amountMain: t.amountMain,
//   //             amountBonus: t.amountBonus,
//   //             amountTickets: t.amountTickets,
//   //             paymentMode: t.paymentMode,
//   //             splits: splits.map((s) => ({
//   //               paymentMode: s.paymentMode,
//   //               amount: s.amount,
//   //             })),
//   //             isReversed: t.isReversed,
//   //             cashierName: t.cashierId
//   //               ? (userMap.get(t.cashierId) ?? "Unknown")
//   //               : "System",
//   //             reversal: t.isReversed
//   //               ? {
//   //                   reason: t.reversalReason,
//   //                   remarks: t.reversalRemarks,
//   //                   reversedAt: t.reversedAt,
//   //                   reversedByName: t.reversedBy
//   //                     ? (userMap.get(t.reversedBy) ?? "Unknown")
//   //                     : null,
//   //                 }
//   //               : null,
//   //           };
//   //         }),
//   //       );

//   //       return {
//   //         customerId: g.customerId,
//   //         customerName: customer?.name ?? "Unknown",
//   //         customerPhone: customer?.phone ?? "—",
//   //         cardRfid: activeCard?.rfidUid ?? "—",
//   //         cardStatus: activeCard?.status ?? "unassigned",
//   //         currentMainBalance: activeCard?.mainBalance ?? "0.00",
//   //         currentBonusBalance: activeCard?.bonusBalance ?? "0.00",
//   //         currentTicketBalance: activeCard?.ticketBalance ?? 0,
//   //         totalRecharged: g.totalRecharged.toFixed(2),
//   //         totalSpent: g.totalSpent.toFixed(2),
//   //         totalReversed: g.totalReversed.toFixed(2),
//   //         totalReissueFees: g.totalReissueFees.toFixed(2),
//   //         ticketsWon: g.ticketsWon,
//   //         ticketsDeposited: g.ticketsDeposited,
//   //         transactionCount: g.transactionCount,
//   //         lastActivityAt: g.lastActivityAt,
//   //         multipleCardsUsed: cardsTouched.length > 1,
//   //         transactions,
//   //       };
//   //     }),
//   //   );

//   //   return {
//   //     summary: {
//   //       totalCustomers: total,
//   //       totalRecharged: summaryRecharged.toFixed(2),
//   //       totalSpent: summarySpent.toFixed(2),
//   //       totalReversed: summaryReversed.toFixed(2),
//   //       totalReissueFees: summaryReissueFees.toFixed(2),
//   //     },
//   //     customers,
//   //     pagination: { page, pageSize, total },
//   //   };
//   // }
//   async getCustomerActivityReport(
//     creator: CreatorContext,
//     query: CustomerActivityReportQuery,
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );
//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 25;

//     const emptyResult = {
//       summary: {
//         totalCustomers: 0,
//         totalRecharged: "0.00",
//         totalSpent: "0.00",
//         totalReversed: "0.00",
//         totalReissueFees: "0.00",
//       },
//       customers: [] as any[],
//       pagination: { page, pageSize, total: 0 },
//     };

//     // Tap-to-filter. A tapped RFID resolves to exactly one customer,
//     // bypassing the fuzzy name/phone search entirely - a wrong card
//     // scanned or a card with no customer both surface as an explicit
//     // tapError, rather than silently falling back to "show everyone,"
//     // which would be a confusing failure mode right at a cashier
//     // counter.
//     let tapFilterCustomerId: string | undefined;
//     if (query.rfidUid) {
//       const tappedCard = await Card.findOne({
//         where: { tenantId: creator.tenantId, rfidUid: query.rfidUid },
//       });
//       if (!tappedCard || !tappedCard.customerId) {
//         return {
//           ...emptyResult,
//           tapError: !tappedCard
//             ? "No card registered with this RFID"
//             : "This card isn't linked to a customer yet",
//         };
//       }
//       tapFilterCustomerId = tappedCard.customerId;
//     }

//     const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
//     if (locationFilter) where.locationId = locationFilter;

//     const allTxs = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );
//     if (allTxs.length === 0) return emptyResult;

//     const cardIds = [...new Set(allTxs.map((t) => t.cardId))];
//     const cards = await Card.findAll({ where: { id: cardIds } });
//     const cardMap = new Map(cards.map((c) => [c.id, c]));

//     // NEW - device batch-lookup, same pattern getTransactionHistory()
//     // already uses in card.service.ts. Without this, every play row
//     // shows a generic "Play / Deduction" label with no way to tell
//     // which physical machine it happened on.
//     const deviceIds = [
//       ...new Set(allTxs.map((t: any) => t.deviceId).filter(Boolean)),
//     ] as string[];
//     const devices = deviceIds.length
//       ? await Device.findAll({
//           where: { id: deviceIds },
//           attributes: ["id", "name", "machineNo"],
//         })
//       : [];
//     const deviceMap = new Map(devices.map((d) => [d.id, d]));

//     const customerIds = [
//       ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
//     ] as string[];
//     let matchedCustomers = customerIds.length
//       ? await Customer.findAll({ where: { id: customerIds } })
//       : [];

//     // Tap-filter takes priority over the text search box. If both are
//     // somehow present in one request, the tap wins - it's the more
//     // precise, deliberate action.
//     if (tapFilterCustomerId) {
//       matchedCustomers = matchedCustomers.filter(
//         (c) => c.id === tapFilterCustomerId,
//       );
//     } else if (query.search) {
//       const term = query.search.toLowerCase();
//       matchedCustomers = matchedCustomers.filter(
//         (c) =>
//           (c.name ?? "").toLowerCase().includes(term) ||
//           (c.phone ?? "").includes(term),
//       );
//     }
//     const allowedCustomerIds = new Set(matchedCustomers.map((c) => c.id));
//     const customerMap = new Map(matchedCustomers.map((c) => [c.id, c]));
//     if (allowedCustomerIds.size === 0) {
//       // A tap that resolved to a real customer with no transactions in
//       // this date range deserves a different message than a generic
//       // "no results" - the customer exists, they just didn't transact
//       // within the selected range.
//       if (tapFilterCustomerId) {
//         return {
//           ...emptyResult,
//           tapError: "No activity for this customer in the selected date range",
//         };
//       }
//       return emptyResult;
//     }

//     const staffIds = [
//       ...new Set(allTxs.map((t) => t.cashierId).filter(Boolean)),
//     ] as string[];
//     const reversedByIds = [
//       ...new Set(allTxs.map((t) => (t as any).reversedBy).filter(Boolean)),
//     ] as string[];
//     const allUserIds = [...new Set([...staffIds, ...reversedByIds])];
//     const users = allUserIds.length
//       ? await User.findAll({ where: { id: allUserIds } })
//       : [];
//     const userMap = new Map(users.map((u) => [u.id, u.name]));

//     const groups = new Map<string, any>();
//     for (const t of allTxs) {
//       const card = cardMap.get(t.cardId);
//       if (!card || !card.customerId || !allowedCustomerIds.has(card.customerId))
//         continue;

//       if (!groups.has(card.customerId)) {
//         groups.set(card.customerId, {
//           customerId: card.customerId,
//           totalRecharged: 0,
//           totalSpent: 0,
//           totalReversed: 0,
//           totalReissueFees: 0,
//           ticketsWon: 0,
//           ticketsDeposited: 0,
//           transactionCount: 0,
//           lastActivityAt: t.createdAt,
//           cardsTouched: new Set<string>(),
//           rawTxs: [] as any[],
//         });
//       }
//       const g = groups.get(card.customerId);
//       g.transactionCount += 1;
//       g.cardsTouched.add(card.id);
//       if (new Date(t.createdAt) > new Date(g.lastActivityAt))
//         g.lastActivityAt = t.createdAt;

//       const finalAmount = parseFloat(t.finalAmount || "0");
//       if (t.type === "recharge") g.totalRecharged += finalAmount;
//       else if (t.type === "deduct") g.totalSpent += finalAmount;
//       else if (t.type === "reversal") g.totalReversed += finalAmount;
//       else if (t.type === "reissue_fee") g.totalReissueFees += finalAmount;
//       else if (t.type === "ticket_credit") g.ticketsWon += t.amountTickets || 0;
//       else if (t.type === "ticket_deposit")
//         g.ticketsDeposited += t.amountTickets || 0;

//       g.rawTxs.push(t);
//     }

//     let summaryRecharged = 0,
//       summarySpent = 0,
//       summaryReversed = 0,
//       summaryReissueFees = 0;
//     for (const g of groups.values()) {
//       summaryRecharged += g.totalRecharged;
//       summarySpent += g.totalSpent;
//       summaryReversed += g.totalReversed;
//       summaryReissueFees += g.totalReissueFees;
//     }

//     const allGroups = [...groups.values()].sort(
//       (a, b) =>
//         new Date(b.lastActivityAt).getTime() -
//         new Date(a.lastActivityAt).getTime(),
//     );
//     const total = allGroups.length;
//     const pageGroups = allGroups.slice((page - 1) * pageSize, page * pageSize);

//     // Splits/reversal detail only enriched for the CURRENT PAGE's
//     // transactions - doing this for every customer in the whole date
//     // range upfront would be wasteful for a busy day.
//     const customers = await Promise.all(
//       pageGroups.map(async (g) => {
//         const customer = customerMap.get(g.customerId);
//         const cardsTouched = [...g.cardsTouched]
//           .map((id) => cardMap.get(id))
//           .filter(Boolean) as any[];
//         const activeCard =
//           cardsTouched.find((c) => c.status === "active") ??
//           cardsTouched[cardsTouched.length - 1];

//         const sortedRaw = [...g.rawTxs].sort(
//           (a: any, b: any) =>
//             new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
//         );

//         const transactions = await Promise.all(
//           sortedRaw.map(async (t: any) => {
//             const card = cardMap.get(t.cardId);
//             const splits =
//               t.paymentMode === "MIXED"
//                 ? await paymentSplitRepository.findByTransaction(
//                     creator.tenantId,
//                     t.id,
//                   )
//                 : [];
//             return {
//               id: t.id,
//               createdAt: t.createdAt,
//               type: t.type,
//               cardRfid: card?.rfidUid ?? "—",
//               finalAmount: t.finalAmount,
//               amountMain: t.amountMain,
//               amountBonus: t.amountBonus,
//               amountTickets: t.amountTickets,
//               paymentMode: t.paymentMode,
//               // NEW - which physical machine this play happened on,
//               // so the frontend can show the actual game name instead
//               // of a generic "Play / Deduction" label.
//               deviceName: t.deviceId
//                 ? (deviceMap.get(t.deviceId)?.name ?? "Unknown device")
//                 : null,
//               machineNo: t.deviceId
//                 ? (deviceMap.get(t.deviceId)?.machineNo ?? null)
//                 : null,
//               splits: splits.map((s) => ({
//                 paymentMode: s.paymentMode,
//                 amount: s.amount,
//               })),
//               isReversed: t.isReversed,
//               cashierName: t.cashierId
//                 ? (userMap.get(t.cashierId) ?? "Unknown")
//                 : "System",
//               reversal: t.isReversed
//                 ? {
//                     reason: t.reversalReason,
//                     remarks: t.reversalRemarks,
//                     reversedAt: t.reversedAt,
//                     reversedByName: t.reversedBy
//                       ? (userMap.get(t.reversedBy) ?? "Unknown")
//                       : null,
//                   }
//                 : null,
//             };
//           }),
//         );

//         return {
//           customerId: g.customerId,
//           customerName: customer?.name ?? "Unknown",
//           customerPhone: customer?.phone ?? "—",
//           cardRfid: activeCard?.rfidUid ?? "—",
//           cardStatus: activeCard?.status ?? "unassigned",
//           currentMainBalance: activeCard?.mainBalance ?? "0.00",
//           currentBonusBalance: activeCard?.bonusBalance ?? "0.00",
//           currentTicketBalance: activeCard?.ticketBalance ?? 0,
//           totalRecharged: g.totalRecharged.toFixed(2),
//           totalSpent: g.totalSpent.toFixed(2),
//           totalReversed: g.totalReversed.toFixed(2),
//           totalReissueFees: g.totalReissueFees.toFixed(2),
//           ticketsWon: g.ticketsWon,
//           ticketsDeposited: g.ticketsDeposited,
//           transactionCount: g.transactionCount,
//           lastActivityAt: g.lastActivityAt,
//           multipleCardsUsed: cardsTouched.length > 1,
//           transactions,
//         };
//       }),
//     );

//     return {
//       summary: {
//         totalCustomers: total,
//         totalRecharged: summaryRecharged.toFixed(2),
//         totalSpent: summarySpent.toFixed(2),
//         totalReversed: summaryReversed.toFixed(2),
//         totalReissueFees: summaryReissueFees.toFixed(2),
//       },
//       customers,
//       pagination: { page, pageSize, total },
//     };
//   }
//   // NEW - Customer Package Report. Full matching set fetched, then
//   // filtered/paginated in JS (same tradeoff already accepted elsewhere
//   // in this service) - simpler and correct when a package-type filter
//   // is applied, since that field lives on the associated Package row,
//   // not on customer_packages itself.
//   async getCustomerPackageReport(
//     creator: CreatorContext,
//     query: CustomerPackageReportQuery,
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );
//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 25;

//     const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
//     if (locationFilter) where.locationId = locationFilter;

//     const allRecords = await customerPackageRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );
//     const filtered = query.packageType
//       ? allRecords.filter((r: any) => r.Package?.type === query.packageType)
//       : allRecords;

//     const total = filtered.length;
//     if (total === 0) {
//       return {
//         summary: {
//           totalAssigned: 0,
//           totalRevenue: "0.00",
//           totalBonusCredited: "0.00",
//           byType: {},
//         },
//         assignments: [],
//         pagination: { page, pageSize, total: 0 },
//       };
//     }

//     const sorted = [...filtered].sort(
//       (a: any, b: any) =>
//         new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
//     );
//     const pageRecords = sorted.slice((page - 1) * pageSize, page * pageSize);

//     const customerIds = [...new Set(pageRecords.map((r: any) => r.customerId))];
//     const cardIds = [
//       ...new Set(pageRecords.map((r: any) => r.cardId).filter(Boolean)),
//     ];
//     const staffIds = [
//       ...new Set(pageRecords.map((r: any) => r.assignedBy).filter(Boolean)),
//     ];
//     const locationIds = [...new Set(pageRecords.map((r: any) => r.locationId))];

//     const [customers, cards, staff, locations] = await Promise.all([
//       customerIds.length
//         ? Customer.findAll({ where: { id: customerIds } })
//         : Promise.resolve([]),
//       cardIds.length
//         ? Card.findAll({ where: { id: cardIds } })
//         : Promise.resolve([]),
//       staffIds.length
//         ? User.findAll({ where: { id: staffIds } })
//         : Promise.resolve([]),
//       Promise.all(
//         locationIds.map((id: string) =>
//           locationRepository.findByIdForTenant(creator.tenantId, id),
//         ),
//       ),
//     ]);
//     const customerMap = new Map(customers.map((c) => [c.id, c]));
//     const cardMap = new Map(cards.map((c) => [c.id, c]));
//     const staffMap = new Map(staff.map((u) => [u.id, u.name]));
//     const locationMap = new Map(
//       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
//     );

//     const assignments = pageRecords.map((r: any) => ({
//       id: r.id,
//       createdAt: r.createdAt,
//       packageName: r.Package?.name ?? "Unknown",
//       packageType: r.Package?.type ?? "other",
//       customerName: customerMap.get(r.customerId)?.name ?? "Unknown",
//       customerPhone: customerMap.get(r.customerId)?.phone ?? "—",
//       cardRfid: r.cardId ? (cardMap.get(r.cardId)?.rfidUid ?? "—") : "—",
//       locationName: locationMap.get(r.locationId) ?? "—",
//       assignedByName: r.assignedBy
//         ? (staffMap.get(r.assignedBy) ?? "Unknown")
//         : "System",
//       amountPaid: r.amountPaid,
//       bonusCredited: r.bonusCredited,
//       guestCount: r.guestCount,
//       durationHours: r.durationHours,
//       expiresAt: r.expiresAt,
//       status: r.status,
//     }));

//     let totalRevenue = 0,
//       totalBonus = 0;
//     const byType: Record<string, { count: number; revenue: number }> = {};
//     for (const r of filtered as any[]) {
//       totalRevenue += parseFloat(r.amountPaid || "0");
//       totalBonus += parseFloat(r.bonusCredited || "0");
//       const type = r.Package?.type ?? "other";
//       if (!byType[type]) byType[type] = { count: 0, revenue: 0 };
//       byType[type].count += 1;
//       byType[type].revenue += parseFloat(r.amountPaid || "0");
//     }
//     const byTypeFormatted = Object.fromEntries(
//       Object.entries(byType).map(([k, v]) => [
//         k,
//         { count: v.count, revenue: v.revenue.toFixed(2) },
//       ]),
//     );

//     return {
//       summary: {
//         totalAssigned: total,
//         totalRevenue: totalRevenue.toFixed(2),
//         totalBonusCredited: totalBonus.toFixed(2),
//         byType: byTypeFormatted,
//       },
//       assignments,
//       pagination: { page, pageSize, total },
//     };
//   }

//   // NEW - shows the full ticket story in one place: tickets credited
//   // (won on the machines, tap-to-add) AND tickets redeemed (spent at
//   // the prize counter). For every redeem row, resolves referenceId
//   // ("redemption-{id}") back to the real RedemptionItem rows, the
//   // same "follow the reference back to a real row" technique
//   // getLostCardReport already uses for feeTransactionId - so this
//   // shows the ACTUAL prizes given out, not just a ticket count.
//   async getTokenRedeemReport(
//     creator: CreatorContext,
//     query: TokenRedeemReportQuery,
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );

//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 50;

//     const where: any = {
//       type:
//         query.direction === "credit"
//           ? "ticket_credit"
//           : query.direction === "redeem"
//             ? "ticket_redeem"
//             : { [Op.in]: ["ticket_credit", "ticket_redeem"] },
//       createdAt: { [Op.between]: [startDate, endDate] },
//     };
//     if (locationFilter) where.locationId = locationFilter;

//     const [rows, total] = await Promise.all([
//       walletTransactionRepository.findForReport(
//         creator.tenantId,
//         where,
//         pageSize,
//         (page - 1) * pageSize,
//       ),
//       walletTransactionRepository.countForReport(creator.tenantId, where),
//     ]);

//     const cardIds = [...new Set(rows.map((r) => r.cardId))];
//     const cards = cardIds.length
//       ? await Card.findAll({ where: { id: cardIds } })
//       : [];
//     const cardMap = new Map(cards.map((c) => [c.id, c]));

//     const customerIds = [
//       ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
//     ] as string[];
//     const customers = customerIds.length
//       ? await Customer.findAll({ where: { id: customerIds } })
//       : [];
//     const customerMap = new Map(customers.map((c) => [c.id, c]));

//     const locationIds = [...new Set(rows.map((r) => r.locationId))];
//     const locations = await Promise.all(
//       locationIds.map((id) =>
//         locationRepository.findByIdForTenant(creator.tenantId, id),
//       ),
//     );
//     const locationMap = new Map(
//       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
//     );

//     const staffIds = [
//       ...new Set(rows.map((r) => r.cashierId).filter(Boolean)),
//     ] as string[];
//     const users = staffIds.length
//       ? await User.findAll({ where: { id: staffIds } })
//       : [];
//     const userMap = new Map(users.map((u) => [u.id, u.name]));

//     const redemptionIds = rows
//       .filter((r) => r.type === "ticket_redeem")
//       .map((r) => r.referenceId.replace("redemption-", ""));
//     const redemptionItems = redemptionIds.length
//       ? await RedemptionItem.findAll({
//           where: { redemptionId: { [Op.in]: redemptionIds } },
//         })
//       : [];
//     const itemsByRedemptionId = new Map<string, any[]>();
//     for (const item of redemptionItems as any[]) {
//       const list = itemsByRedemptionId.get(item.redemptionId) ?? [];
//       list.push(item);
//       itemsByRedemptionId.set(item.redemptionId, list);
//     }

//     const detailedRows = rows.map((r) => {
//       const card = cardMap.get(r.cardId);
//       const customer = card?.customerId
//         ? customerMap.get(card.customerId)
//         : null;
//       const redemptionId =
//         r.type === "ticket_redeem"
//           ? r.referenceId.replace("redemption-", "")
//           : null;
//       const prizes = redemptionId
//         ? (itemsByRedemptionId.get(redemptionId) ?? []).map((i: any) => ({
//             prizeName: i.prizeName,
//             qty: i.qty,
//             ticketCost: i.ticketCost,
//           }))
//         : [];

//       return {
//         id: r.id,
//         createdAt: r.createdAt,
//         type: r.type,
//         amountTickets: r.amountTickets,
//         balanceAfterTickets: r.balanceAfterTickets,
//         customerId: customer?.id ?? null,
//         customerName: customer?.name ?? "—",
//         customerPhone: customer?.phone ?? "—",
//         cardId: card?.id ?? null,
//         rfidUid: card?.rfidUid ?? "—",
//         locationName: locationMap.get(r.locationId) ?? "—",
//         staffName: r.cashierId
//           ? (userMap.get(r.cashierId) ?? "Unknown")
//           : "System",
//         prizes,
//       };
//     });

//     const allMatching = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );
//     const totalCredited = allMatching
//       .filter((r) => r.type === "ticket_credit")
//       .reduce((sum, r) => sum + r.amountTickets, 0);
//     const totalRedeemed = allMatching
//       .filter((r) => r.type === "ticket_redeem")
//       .reduce((sum, r) => sum + r.amountTickets, 0);

//     return {
//       summary: {
//         totalCredited,
//         totalRedeemed,
//         netTickets: totalCredited - totalRedeemed,
//         transactionCount: allMatching.length,
//       },
//       transactions: detailedRows,
//       pagination: { page, pageSize, total },
//     };
//   }

//   // NEW - shows BOTH halves of direct selling in one report: a prize
//   // handed over for cash instead of tickets, and a plain inventory
//   // item sold outright. Summary breaks revenue down by which of the
//   // two it actually came from, since that's what tells a manager
//   // whether this feature is mostly saving lost redemption sales,
//   // mostly moving inventory, or a genuine mix.
//   async getDirectSaleReport(
//     creator: CreatorContext,
//     query: DirectSaleReportQuery,
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );

//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 50;

//     const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
//     if (locationFilter) where.locationId = locationFilter;
//     if (query.paymentMode) where.paymentMode = query.paymentMode;

//     const itemInclude: any = { model: DirectSaleItem };
//     if (query.source === "prize") {
//       itemInclude.where = { prizeId: { [Op.ne]: null } };
//       itemInclude.required = true;
//     } else if (query.source === "inventory") {
//       itemInclude.where = { inventoryItemId: { [Op.ne]: null } };
//       itemInclude.required = true;
//     }

//     const [rows, total] = await Promise.all([
//       // FIXED - same typing gap as the count() call below: distinct
//       // is a valid Sequelize findAll() option at runtime, but this
//       // model's generated FindOptions type doesn't include it either.
//       DirectSale.findAll({
//         where,
//         include: [itemInclude],
//         order: [["createdAt", "DESC"]],
//         limit: pageSize,
//         offset: (page - 1) * pageSize,
//         distinct: true,
//       } as any),
//       // FIXED - distinct/col are valid Sequelize count() options at
//       // runtime, but this model's generated TypeScript typings
//       // (InferAttributes-based) don't include them in the count-
//       // specific options type, causing a compile error. Same "cast
//       // past a typing gap Sequelize itself doesn't fully cover"
//       // pattern already used elsewhere in this codebase.
//       DirectSale.count({
//         where,
//         include: query.source ? [{ ...itemInclude, attributes: [] }] : [],
//         distinct: true,
//         col: "id",
//       } as any),
//     ]);

//     const customerIds = [
//       ...new Set(rows.map((r: any) => r.customerId).filter(Boolean)),
//     ] as string[];
//     const customers = customerIds.length
//       ? await Customer.findAll({ where: { id: customerIds } })
//       : [];
//     const customerMap = new Map(customers.map((c) => [c.id, c]));

//     const cashierIds = [
//       ...new Set(rows.map((r: any) => r.cashierId)),
//     ] as string[];
//     const users = cashierIds.length
//       ? await User.findAll({ where: { id: cashierIds } })
//       : [];
//     const userMap = new Map(users.map((u) => [u.id, u.name]));

//     const locationIds = [...new Set(rows.map((r: any) => r.locationId))];
//     const locations = await Promise.all(
//       locationIds.map((id) =>
//         locationRepository.findByIdForTenant(creator.tenantId, id),
//       ),
//     );
//     const locationMap = new Map(
//       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
//     );

//     const detailedRows = rows.map((r: any) => {
//       const customer = r.customerId ? customerMap.get(r.customerId) : null;
//       const items = (r.DirectSaleItems ?? []).map((i: any) => ({
//         itemName: i.itemName,
//         source: i.prizeId ? "prize" : "inventory",
//         qty: i.qty,
//         unitPrice: i.unitPrice,
//         lineTotal: i.lineTotal,
//       }));
//       return {
//         id: r.id,
//         createdAt: r.createdAt,
//         totalAmount: r.totalAmount,
//         paymentMode: r.paymentMode,
//         receiptNumber: r.receiptNumber,
//         notes: r.notes,
//         customerId: r.customerId,
//         customerName: customer?.name ?? null,
//         customerPhone: customer?.phone ?? null,
//         locationName: locationMap.get(r.locationId) ?? "—",
//         cashierName: userMap.get(r.cashierId) ?? "Unknown",
//         items,
//       };
//     });

//     const allMatching = await DirectSale.findAll({
//       where,
//       include: [
//         query.source
//           ? { model: DirectSaleItem, where: itemInclude.where, required: true }
//           : { model: DirectSaleItem },
//       ],
//     });

//     let prizeRevenue = 0;
//     let inventoryRevenue = 0;
//     for (const sale of allMatching as any[]) {
//       for (const item of sale.DirectSaleItems ?? []) {
//         const lineTotal = parseFloat(item.lineTotal);
//         if (item.prizeId) prizeRevenue += lineTotal;
//         else inventoryRevenue += lineTotal;
//       }
//     }
//     const totalRevenue = allMatching.reduce(
//       (sum, r: any) => sum + parseFloat(r.totalAmount),
//       0,
//     );

//     return {
//       summary: {
//         saleCount: allMatching.length,
//         totalRevenue: totalRevenue.toFixed(2),
//         prizeRevenue: prizeRevenue.toFixed(2),
//         inventoryRevenue: inventoryRevenue.toFixed(2),
//         averageSale:
//           allMatching.length > 0
//             ? (totalRevenue / allMatching.length).toFixed(2)
//             : "0.00",
//       },
//       sales: detailedRows,
//       pagination: { page, pageSize, total },
//     };
//   }
//   // NEW - Card Reversal Report. Every transaction that has EVER been
//   // reversed, filtered by when the reversal itself happened
//   // (reversedAt), not when the original transaction happened - this
//   // is an audit trail of reversal ACTIVITY in the selected range, not
//   // "transactions from this range that later got reversed." Reuses
//   // walletTransactionRepository's generic report helpers, same as
//   // getPaymentReport above.
//   async getCardReversalReport(
//     creator: CreatorContext,
//     query: CardReversalReportQuery,
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );

//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 50;

//     const where: any = {
//       isReversed: true,
//       reversedAt: { [Op.between]: [startDate, endDate] },
//     };
//     if (locationFilter) where.locationId = locationFilter;
//     if (query.reason) where.reversalReason = query.reason;
//     if (query.reversedBy) where.reversedBy = query.reversedBy;

//     const [rows, total] = await Promise.all([
//       walletTransactionRepository.findForReport(
//         creator.tenantId,
//         where,
//         pageSize,
//         (page - 1) * pageSize,
//       ),
//       walletTransactionRepository.countForReport(creator.tenantId, where),
//     ]);

//     const cardIds = [...new Set(rows.map((r) => r.cardId))];
//     const cards = cardIds.length
//       ? await Card.findAll({ where: { id: cardIds } })
//       : [];
//     const cardMap = new Map(cards.map((c) => [c.id, c]));

//     const customerIds = [
//       ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
//     ] as string[];
//     const customers = customerIds.length
//       ? await Customer.findAll({ where: { id: customerIds } })
//       : [];
//     const customerMap = new Map(customers.map((c) => [c.id, c]));

//     const deviceIds = [
//       ...new Set(rows.map((r: any) => r.deviceId).filter(Boolean)),
//     ] as string[];
//     const devices = deviceIds.length
//       ? await Device.findAll({
//           where: { id: deviceIds },
//           attributes: ["id", "name", "machineNo"],
//         })
//       : [];
//     const deviceMap = new Map(devices.map((d) => [d.id, d]));

//     const reversedByIds = [
//       ...new Set(rows.map((r: any) => r.reversedBy).filter(Boolean)),
//     ] as string[];
//     const users = reversedByIds.length
//       ? await User.findAll({ where: { id: reversedByIds } })
//       : [];
//     const userMap = new Map(users.map((u) => [u.id, u.name]));

//     const locationIds = [...new Set(rows.map((r) => r.locationId))];
//     const locations = await Promise.all(
//       locationIds.map((id) =>
//         locationRepository.findByIdForTenant(creator.tenantId, id),
//       ),
//     );
//     const locationMap = new Map(
//       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
//     );

//     const detailedRows = rows.map((r: any) => {
//       const card = cardMap.get(r.cardId);
//       const customer = card?.customerId
//         ? customerMap.get(card.customerId)
//         : null;
//       const device = r.deviceId ? deviceMap.get(r.deviceId) : null;
//       return {
//         id: r.id,
//         originalType: r.type,
//         createdAt: r.createdAt,
//         finalAmount: r.finalAmount,
//         amountMain: r.amountMain,
//         amountBonus: r.amountBonus,
//         amountTickets: r.amountTickets,
//         cardRfid: card?.rfidUid ?? "—",
//         customerName: customer?.name ?? "Unknown",
//         customerPhone: customer?.phone ?? "—",
//         deviceName: device?.name ?? null,
//         machineNo: device?.machineNo ?? null,
//         locationName: locationMap.get(r.locationId) ?? "—",
//         reversalReason: r.reversalReason,
//         reversalRemarks: r.reversalRemarks,
//         reversedAt: r.reversedAt,
//         reversedByName: r.reversedBy
//           ? (userMap.get(r.reversedBy) ?? "Unknown")
//           : "Unknown",
//       };
//     });

//     // Summary reflects the FULL filtered range, same pattern every
//     // other report in this file follows.
//     const allMatching = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );
//     const byReason: Record<string, number> = {
//       wrong_package: 0,
//       cashier_error: 0,
//       customer_changed_mind: 0,
//       duplicate_charge: 0,
//       other: 0,
//     };
//     let totalAmountReversed = 0;
//     const byStaffCount = new Map<string, number>();
//     for (const t of allMatching as any[]) {
//       const reason = t.reversalReason ?? "other";
//       byReason[reason] = (byReason[reason] ?? 0) + 1;
//       totalAmountReversed += parseFloat(t.finalAmount || "0");
//       if (t.reversedBy) {
//         byStaffCount.set(
//           t.reversedBy,
//           (byStaffCount.get(t.reversedBy) ?? 0) + 1,
//         );
//       }
//     }
//     const staffIdsForSummary = [...byStaffCount.keys()];
//     const staffUsers = staffIdsForSummary.length
//       ? await User.findAll({ where: { id: staffIdsForSummary } })
//       : [];
//     const staffNameMap = new Map(staffUsers.map((u) => [u.id, u.name]));
//     const byStaff = [...byStaffCount.entries()]
//       .map(([id, count]) => ({
//         staffId: id,
//         staffName: staffNameMap.get(id) ?? "Unknown",
//         count,
//       }))
//       .sort((a, b) => b.count - a.count);

//     return {
//       summary: {
//         totalReversals: allMatching.length,
//         totalAmountReversed: totalAmountReversed.toFixed(2),
//         byReason,
//         byStaff,
//       },
//       reversals: detailedRows,
//       pagination: { page, pageSize, total },
//     };
//   }
//   // NEW - VIP Customer Report. Every customer currently flagged
//   // isVip: true (set by evaluateVipStatusWithinTransaction whenever a
//   // single recharge crosses the branch's vipThreshold), with their
//   // spending pattern over the selected date range. Location scoping
//   // filters WHICH customers show up (their registered branch), not
//   // which transactions count - a VIP customer's activity across any
//   // branch they've played at still shows in their own row.
//   async getVipCustomerReport(
//     creator: CreatorContext,
//     query: VipCustomerReportQuery,
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );
//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 25;

//     const customerWhere: any = { tenantId: creator.tenantId, isVip: true };
//     if (locationFilter) customerWhere.locationId = { [Op.in]: locationFilter };

//     let vipCustomers = await Customer.findAll({ where: customerWhere });

//     if (query.search) {
//       const term = query.search.toLowerCase();
//       vipCustomers = vipCustomers.filter(
//         (c) =>
//           (c.name ?? "").toLowerCase().includes(term) ||
//           (c.phone ?? "").includes(term),
//       );
//     }

//     const total = vipCustomers.length;
//     if (total === 0) {
//       return {
//         summary: {
//           totalVipCustomers: 0,
//           totalRechargedInRange: "0.00",
//           totalSpentInRange: "0.00",
//         },
//         customers: [],
//         pagination: { page, pageSize, total: 0 },
//       };
//     }

//     const sorted = [...vipCustomers].sort((a, b) =>
//       (a.name ?? "").localeCompare(b.name ?? ""),
//     );
//     const pageCustomers = sorted.slice((page - 1) * pageSize, page * pageSize);
//     const pageCustomerIds = pageCustomers.map((c) => c.id);

//     const cards = await Card.findAll({
//       where: { customerId: { [Op.in]: pageCustomerIds } },
//     });
//     const cardIds = cards.map((c) => c.id);
//     const cardsByCustomer = new Map<string, any[]>();
//     for (const c of cards) {
//       if (!c.customerId) continue;
//       const list = cardsByCustomer.get(c.customerId) ?? [];
//       list.push(c);
//       cardsByCustomer.set(c.customerId, list);
//     }

//     const txWhere: any = {
//       cardId: { [Op.in]: cardIds },
//       createdAt: { [Op.between]: [startDate, endDate] },
//     };
//     const txs = cardIds.length
//       ? await walletTransactionRepository.findAllForReport(
//           creator.tenantId,
//           txWhere,
//         )
//       : [];
//     const txsByCard = new Map<string, any[]>();
//     for (const t of txs) {
//       const list = txsByCard.get(t.cardId) ?? [];
//       list.push(t);
//       txsByCard.set(t.cardId, list);
//     }

//     const locationIds = [
//       ...new Set(pageCustomers.map((c) => c.locationId).filter(Boolean)),
//     ] as string[];
//     const locations = await Promise.all(
//       locationIds.map((id) =>
//         locationRepository.findByIdForTenant(creator.tenantId, id),
//       ),
//     );
//     const locationMap = new Map(
//       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
//     );

//     let summaryRecharged = 0;
//     let summarySpent = 0;

//     const customersResult = pageCustomers
//       .map((c) => {
//         const myCards = cardsByCustomer.get(c.id) ?? [];
//         const activeCard =
//           myCards.find((cc) => cc.status === "active") ??
//           myCards[myCards.length - 1];

//         let recharged = 0;
//         let spent = 0;
//         let lastActivityAt: Date | null = null;
//         for (const card of myCards) {
//           const cardTxs = txsByCard.get(card.id) ?? [];
//           for (const t of cardTxs) {
//             const amt = parseFloat(t.finalAmount || "0");
//             if (t.type === "recharge") recharged += amt;
//             else if (t.type === "deduct") spent += amt;
//             if (
//               !lastActivityAt ||
//               new Date(t.createdAt) > new Date(lastActivityAt)
//             ) {
//               lastActivityAt = t.createdAt;
//             }
//           }
//         }
//         summaryRecharged += recharged;
//         summarySpent += spent;

//         return {
//           customerId: c.id,
//           customerName: c.name,
//           customerPhone: c.phone,
//           locationName: c.locationId
//             ? (locationMap.get(c.locationId) ?? "—")
//             : "—",
//           cardRfid: activeCard?.rfidUid ?? "—",
//           currentMainBalance: activeCard?.mainBalance ?? "0.00",
//           currentBonusBalance: activeCard?.bonusBalance ?? "0.00",
//           currentTicketBalance: activeCard?.ticketBalance ?? 0,
//           totalRechargedInRange: recharged.toFixed(2),
//           totalSpentInRange: spent.toFixed(2),
//           lastActivityAt,
//         };
//       })
//       .sort(
//         (a, b) => Number(b.totalSpentInRange) - Number(a.totalSpentInRange),
//       );

//     return {
//       summary: {
//         totalVipCustomers: total,
//         totalRechargedInRange: summaryRecharged.toFixed(2),
//         totalSpentInRange: summarySpent.toFixed(2),
//       },
//       customers: customersResult,
//       pagination: { page, pageSize, total },
//     };
//   }
//   // NEW - Peak Hours Report. Groups every paid play by the hour of
//   // day it happened in, answering "when is the floor busiest" for
//   // staffing decisions. Scoped to type: "deduct" only (a play), not
//   // recharges/reversals - "when are people playing" is a different
//   // question from "when do we collect payments."
//   async getPeakHoursReport(
//     creator: CreatorContext,
//     query: { startDate: string; endDate: string; locationId?: string },
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );
//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);

//     const where: any = {
//       type: "deduct",
//       createdAt: { [Op.between]: [startDate, endDate] },
//     };
//     if (locationFilter) where.locationId = locationFilter;

//     const txs = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );

//     // 24 buckets, one per hour of day (0-23), aggregated across every
//     // day in the range - "6 PM is busy" regardless of which specific
//     // date it fell on.
//     const hourly = Array.from({ length: 24 }, (_, hour) => ({
//       hour,
//       totalPlays: 0,
//       totalRevenue: 0,
//     }));

//     for (const t of txs as any[]) {
//       // FIXED - was `new Date(t.createdAt).getHours()`, which reads
//       // the hour in the SERVER's own timezone (UTC on Railway), not
//       // IST - a 9 PM IST sale was bucketed as 3 PM, and anything in
//       // the first ~5.5 hours of the IST day rolled onto the wrong
//       // hour-of-day bucket entirely. istHour (date.util.ts) is the
//       // correct, IST-aware equivalent.
//       const hour = istHour(new Date(t.createdAt));
//       hourly[hour].totalPlays += 1;
//       hourly[hour].totalRevenue += parseFloat(t.finalAmount || "0");
//     }

//     const formatted = hourly.map((h) => ({
//       hour: h.hour,
//       label: this.formatHourLabel(h.hour),
//       totalPlays: h.totalPlays,
//       totalRevenue: Number(h.totalRevenue.toFixed(2)),
//     }));

//     const peakHour = [...formatted].sort(
//       (a, b) => b.totalPlays - a.totalPlays,
//     )[0];

//     // Also break down by day-of-week (0=Sunday...6=Saturday) - useful
//     // for "are weekends busier than weekdays" at a glance, without a
//     // separate endpoint.
//     const dayOfWeek = Array.from({ length: 7 }, (_, day) => ({
//       day,
//       label: [
//         "Sunday",
//         "Monday",
//         "Tuesday",
//         "Wednesday",
//         "Thursday",
//         "Friday",
//         "Saturday",
//       ][day],
//       totalPlays: 0,
//       totalRevenue: 0,
//     }));
//     for (const t of txs as any[]) {
//       // FIXED - was `new Date(t.createdAt).getDay()`, same UTC-vs-IST
//       // bug as the hourly bucketing above: a 1 AM IST Tuesday
//       // transaction is 7:30 PM UTC Monday, so getDay() was silently
//       // attributing early-morning sales to the PREVIOUS calendar day.
//       const day = istDayOfWeek(new Date(t.createdAt));
//       dayOfWeek[day].totalPlays += 1;
//       dayOfWeek[day].totalRevenue += parseFloat(t.finalAmount || "0");
//     }
//     const dayOfWeekFormatted = dayOfWeek.map((d) => ({
//       ...d,
//       totalRevenue: Number(d.totalRevenue.toFixed(2)),
//     }));

//     return {
//       summary: {
//         totalPlays: txs.length,
//         totalRevenue: Number(
//           (txs as any[])
//             .reduce((sum, t) => sum + parseFloat(t.finalAmount || "0"), 0)
//             .toFixed(2),
//         ),
//         peakHour: peakHour
//           ? { label: peakHour.label, totalPlays: peakHour.totalPlays }
//           : null,
//       },
//       hourly: formatted,
//       dayOfWeek: dayOfWeekFormatted,
//     };
//   }

//   private formatHourLabel(hour: number): string {
//     const period = hour < 12 ? "AM" : "PM";
//     const display = hour % 12 === 0 ? 12 : hour % 12;
//     return `${display} ${period}`;
//   }
//   // NEW - Staff Performance Report. Aggregates every staff-initiated
//   // transaction (cashierId present - excludes system-generated
//   // "deduct" rows from device taps, which have no cashier) by who
//   // processed it. Pagination is over the STAFF list, not raw
//   // transactions - same reasoning as Game Report's per-device
//   // pagination: the aggregated array is bounded by staff count (tens,
//   // not thousands), so slicing in memory after one query is both
//   // correct and cheap.
//   async getStaffPerformanceReport(
//     creator: CreatorContext,
//     query: StaffPerformanceReportQuery,
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );
//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 25;

//     const emptyResult = {
//       summary: { totalStaff: 0, totalCollection: "0.00", totalTransactions: 0 },
//       staff: [] as any[],
//       pagination: { total: 0, page, pageSize, totalPages: 1 },
//     };

//     const where: any = {
//       cashierId: { [Op.ne]: null },
//       createdAt: { [Op.between]: [startDate, endDate] },
//     };
//     if (locationFilter) where.locationId = locationFilter;

//     const txs = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );

//     // Separately fetch reversals PERFORMED by staff in this range -
//     // a different action (reversedBy) from the transactions above
//     // (cashierId), so it needs its own query rather than being
//     // folded into the same where clause.
//     const reversalWhere: any = {
//       isReversed: true,
//       reversedBy: { [Op.ne]: null },
//       reversedAt: { [Op.between]: [startDate, endDate] },
//     };
//     if (locationFilter) reversalWhere.locationId = locationFilter;
//     const reversalTxs = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       reversalWhere,
//     );

//     if (txs.length === 0 && reversalTxs.length === 0) return emptyResult;

//     const groups = new Map<string, any>();
//     const ensureGroup = (staffId: string, fallbackDate: Date) => {
//       if (!groups.has(staffId)) {
//         groups.set(staffId, {
//           staffId,
//           transactionCount: 0,
//           totalCollection: 0,
//           rechargeCount: 0,
//           rechargeAmount: 0,
//           reissueCount: 0,
//           reissueFeeAmount: 0,
//           ticketsAdded: 0,
//           reversalsPerformed: 0,
//           lastActivityAt: fallbackDate,
//         });
//       }
//       return groups.get(staffId);
//     };

//     for (const t of txs as any[]) {
//       const g = ensureGroup(t.cashierId, t.createdAt);
//       g.transactionCount += 1;
//       const amt = parseFloat(t.finalAmount || "0");
//       if (new Date(t.createdAt) > new Date(g.lastActivityAt)) {
//         g.lastActivityAt = t.createdAt;
//       }
//       if (t.type === "recharge") {
//         g.rechargeCount += 1;
//         g.rechargeAmount += amt;
//         g.totalCollection += amt;
//       } else if (t.type === "reissue_fee") {
//         g.reissueCount += 1;
//         g.reissueFeeAmount += amt;
//         g.totalCollection += amt;
//       } else if (t.type === "ticket_credit") {
//         g.ticketsAdded += t.amountTickets || 0;
//       }
//     }

//     for (const t of reversalTxs as any[]) {
//       const g = ensureGroup(t.reversedBy, t.reversedAt);
//       g.reversalsPerformed += 1;
//       if (new Date(t.reversedAt) > new Date(g.lastActivityAt)) {
//         g.lastActivityAt = t.reversedAt;
//       }
//     }

//     const staffIds = [...groups.keys()];
//     const users = staffIds.length
//       ? await User.findAll({ where: { id: staffIds } })
//       : [];
//     const userMap = new Map(users.map((u) => [u.id, u.name]));

//     const allStaff = [...groups.values()]
//       .map((g) => ({
//         staffId: g.staffId,
//         staffName: userMap.get(g.staffId) ?? "Unknown",
//         transactionCount: g.transactionCount,
//         totalCollection: Number(g.totalCollection.toFixed(2)),
//         rechargeCount: g.rechargeCount,
//         rechargeAmount: Number(g.rechargeAmount.toFixed(2)),
//         reissueCount: g.reissueCount,
//         reissueFeeAmount: Number(g.reissueFeeAmount.toFixed(2)),
//         ticketsAdded: g.ticketsAdded,
//         reversalsPerformed: g.reversalsPerformed,
//         lastActivityAt: g.lastActivityAt,
//       }))
//       .sort((a, b) => b.totalCollection - a.totalCollection);

//     const total = allStaff.length;
//     const totalPages = Math.max(1, Math.ceil(total / pageSize));
//     const staff = allStaff.slice((page - 1) * pageSize, page * pageSize);

//     return {
//       summary: {
//         totalStaff: allStaff.length,
//         totalCollection: allStaff
//           .reduce((sum, s) => sum + s.totalCollection, 0)
//           .toFixed(2),
//         totalTransactions: allStaff.reduce(
//           (sum, s) => sum + s.transactionCount,
//           0,
//         ),
//       },
//       staff,
//       pagination: { total, page, pageSize, totalPages },
//     };
//   }

//   // NEW - Branch Comparison Report. Every branch the caller can see
//   // (all branches tenant-wide for tenant_super_admin, only their
//   // assigned branches for location_admin), WITH zero-activity
//   // branches still included - a branch that genuinely had no plays
//   // this range is itself a useful signal, not something to silently
//   // omit from the comparison. Pagination is over the branch list,
//   // which for any real tenant is small (tens at most).
//   async getBranchComparisonReport(
//     creator: CreatorContext,
//     query: BranchComparisonReportQuery,
//   ) {
//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 25;

//     const locationWhere: any = { tenantId: creator.tenantId };
//     if (creator.role !== "tenant_super_admin") {
//       locationWhere.id = { [Op.in]: creator.locationIds };
//     }
//     const allLocations = await Location.findAll({ where: locationWhere });

//     if (allLocations.length === 0) {
//       return {
//         summary: { totalBranches: 0, totalRevenue: "0.00", totalPlays: 0 },
//         branches: [],
//         pagination: { total: 0, page, pageSize, totalPages: 1 },
//       };
//     }

//     const locationIds = allLocations.map((l) => l.id);
//     const where: any = {
//       locationId: { [Op.in]: locationIds },
//       createdAt: { [Op.between]: [startDate, endDate] },
//     };
//     const txs = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );

//     const stats = new Map<
//       string,
//       {
//         totalPlays: number;
//         totalRevenue: number;
//         totalRecharged: number;
//         uniqueCustomers: Set<string>;
//       }
//     >();
//     for (const loc of allLocations) {
//       stats.set(loc.id, {
//         totalPlays: 0,
//         totalRevenue: 0,
//         totalRecharged: 0,
//         uniqueCustomers: new Set(),
//       });
//     }
//     for (const t of txs as any[]) {
//       const s = stats.get(t.locationId);
//       if (!s) continue;
//       const amt = parseFloat(t.finalAmount || "0");
//       if (t.type === "deduct") {
//         s.totalPlays += 1;
//         s.totalRevenue += amt;
//         s.uniqueCustomers.add(t.cardId);
//       } else if (t.type === "recharge") {
//         s.totalRecharged += amt;
//       }
//     }

//     const allBranches = allLocations
//       .map((loc) => {
//         const s = stats.get(loc.id)!;
//         return {
//           locationId: loc.id,
//           locationName: loc.name,
//           totalPlays: s.totalPlays,
//           totalRevenue: Number(s.totalRevenue.toFixed(2)),
//           totalRecharged: Number(s.totalRecharged.toFixed(2)),
//           uniqueCustomers: s.uniqueCustomers.size,
//         };
//       })
//       .sort((a, b) => b.totalRevenue - a.totalRevenue);

//     const total = allBranches.length;
//     const totalPages = Math.max(1, Math.ceil(total / pageSize));
//     const branches = allBranches.slice((page - 1) * pageSize, page * pageSize);

//     return {
//       summary: {
//         totalBranches: allBranches.length,
//         totalRevenue: allBranches
//           .reduce((sum, b) => sum + b.totalRevenue, 0)
//           .toFixed(2),
//         totalPlays: allBranches.reduce((sum, b) => sum + b.totalPlays, 0),
//       },
//       branches,
//       pagination: { total, page, pageSize, totalPages },
//     };
//   }

//   // NEW - New vs Returning Customer Report. "New" means the
//   // customer's OWN account was created within the selected date
//   // range (Customer.createdAt) - not their first transaction, since
//   // a customer can be registered without immediately playing.
//   // "Returning" means they transacted in this range but their
//   // account predates it. This deliberately does NOT require a
//   // transaction to count as "new" - a walk-in who registers but
//   // hasn't recharged yet is still a genuinely new customer for
//   // growth-tracking purposes.
//   async getNewVsReturningReport(
//     creator: CreatorContext,
//     query: NewVsReturningReportQuery,
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );
//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 25;

//     const customerWhere: any = { tenantId: creator.tenantId };
//     if (locationFilter) {
//       customerWhere.locationId = Array.isArray(locationFilter)
//         ? { [Op.in]: locationFilter }
//         : locationFilter;
//     }

//     const newCustomerWhere: any = {
//       ...customerWhere,
//       createdAt: { [Op.between]: [startDate, endDate] },
//     };
//     const newCustomers = await Customer.findAll({ where: newCustomerWhere });
//     const newCustomerIds = new Set(newCustomers.map((c) => c.id));

//     // Returning = transacted in range AND their account predates
//     // the range start. Found via transactions (not a customer-table
//     // date filter), since "returning" is inherently about ACTIVITY,
//     // not registration.
//     const txWhere: any = { createdAt: { [Op.between]: [startDate, endDate] } };
//     if (locationFilter) txWhere.locationId = locationFilter;
//     const txs = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       txWhere,
//     );

//     const cardIds = [...new Set(txs.map((t) => t.cardId))];
//     const cards = cardIds.length
//       ? await Card.findAll({ where: { id: cardIds } })
//       : [];
//     const cardMap = new Map(cards.map((c) => [c.id, c]));

//     const activeCustomerIds = new Set<string>();
//     for (const t of txs) {
//       const card = cardMap.get(t.cardId);
//       if (card?.customerId) activeCustomerIds.add(card.customerId);
//     }

//     const returningCustomerIds = [...activeCustomerIds].filter(
//       (id) => !newCustomerIds.has(id),
//     );
//     const returningCustomers = returningCustomerIds.length
//       ? await Customer.findAll({ where: { id: returningCustomerIds } })
//       : [];

//     // Per-customer transaction totals, needed for both segments'
//     // detail rows.
//     const spendByCustomer = new Map<
//       string,
//       { recharged: number; spent: number; lastActivityAt: Date }
//     >();
//     for (const t of txs) {
//       const card = cardMap.get(t.cardId);
//       if (!card?.customerId) continue;
//       if (!spendByCustomer.has(card.customerId)) {
//         spendByCustomer.set(card.customerId, {
//           recharged: 0,
//           spent: 0,
//           lastActivityAt: t.createdAt,
//         });
//       }
//       const s = spendByCustomer.get(card.customerId)!;
//       const amt = parseFloat(t.finalAmount || "0");
//       if (t.type === "recharge") s.recharged += amt;
//       else if (t.type === "deduct") s.spent += amt;
//       if (new Date(t.createdAt) > new Date(s.lastActivityAt)) {
//         s.lastActivityAt = t.createdAt;
//       }
//     }

//     const buildRow = (c: any, segment: "new" | "returning") => {
//       const s = spendByCustomer.get(c.id);
//       return {
//         customerId: c.id,
//         customerName: c.name,
//         customerPhone: c.phone,
//         segment,
//         registeredAt: c.createdAt,
//         totalRecharged: (s?.recharged ?? 0).toFixed(2),
//         totalSpent: (s?.spent ?? 0).toFixed(2),
//         lastActivityAt: s?.lastActivityAt ?? null,
//       };
//     };

//     let allRows = [
//       ...newCustomers.map((c) => buildRow(c, "new")),
//       ...returningCustomers.map((c) => buildRow(c, "returning")),
//     ];

//     if (query.segment) {
//       allRows = allRows.filter((r) => r.segment === query.segment);
//     }
//     allRows.sort(
//       (a, b) =>
//         new Date(b.lastActivityAt ?? b.registeredAt).getTime() -
//         new Date(a.lastActivityAt ?? a.registeredAt).getTime(),
//     );

//     const total = allRows.length;
//     const totalPages = Math.max(1, Math.ceil(total / pageSize));
//     const customers = allRows.slice((page - 1) * pageSize, page * pageSize);

//     return {
//       summary: {
//         totalNew: newCustomers.length,
//         totalReturning: returningCustomers.length,
//         newCustomerRevenue: newCustomers
//           .reduce((sum, c) => sum + (spendByCustomer.get(c.id)?.spent ?? 0), 0)
//           .toFixed(2),
//         returningCustomerRevenue: returningCustomers
//           .reduce((sum, c) => sum + (spendByCustomer.get(c.id)?.spent ?? 0), 0)
//           .toFixed(2),
//       },
//       customers,
//       pagination: { total, page, pageSize, totalPages },
//     };
//   }
// }

// export default new ReportService();

// // export default new ReportService();
// import { Op } from "sequelize";
// import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// import paymentSplitRepository from "../repositories/paymentSplit.repository";
// import cardReissueRepository from "../repositories/cardReissue.repository";
// import customerPackageRepository from "../repositories/customerPackage.repository";
// import { LocationRepository } from "../repositories/location.repository";
// import Device from "../db/models/device";
// import { istStart, istEnd, istHour, istDayOfWeek } from "../utils/date.util";
// import { getPartyCollection } from "./partyCollection.service";

// import { ForbiddenError } from "../utils/errors/app.error";
// import User from "../db/models/user";
// import Customer from "../db/models/customer";
// import Card from "../db/models/card";
// import CardResetLog from "../db/models/cardResetingLog";
// import RedemptionItem from "../db/models/redemptionItem";
// import DirectSale from "../db/models/directSale";
// import DirectSaleItem from "../db/models/directSaleItem";
// import Location from "../db/models/location";
// import {
//   PaymentReportQuery,
//   LostCardReportQuery,
//   CustomerActivityReportQuery,
//   CustomerPackageReportQuery,
//   TokenRedeemReportQuery,
//   DirectSaleReportQuery,
//   CardReversalReportQuery,
//   VipCustomerReportQuery,
//   NewVsReturningReportQuery,
//   BranchComparisonReportQuery,
//   StaffPerformanceReportQuery,
// } from "../dto/report.dto";

// const locationRepository = new LocationRepository();

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// class ReportService {
//   private resolveLocationFilter(
//     creator: CreatorContext,
//     requestedLocationId?: string,
//   ): string[] | undefined {
//     if (creator.role === "tenant_super_admin") {
//       return requestedLocationId ? [requestedLocationId] : undefined;
//     }
//     if (
//       requestedLocationId &&
//       !creator.locationIds.includes(requestedLocationId)
//     ) {
//       throw new ForbiddenError(
//         "You don't have access to that branch's reports",
//       );
//     }
//     return creator.locationIds;
//   }

//   async getPaymentReport(creator: CreatorContext, query: PaymentReportQuery) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );

//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 50;

//     const where: any = {
//       type: "recharge",
//       createdAt: { [Op.between]: [startDate, endDate] },
//     };
//     if (locationFilter) where.locationId = locationFilter;
//     if (query.paymentMode) where.paymentMode = query.paymentMode;
//     if (query.cashierId) where.cashierId = query.cashierId;
//     if (!query.includeReversed) where.isReversed = false;

//     const [rows, total] = await Promise.all([
//       walletTransactionRepository.findForReport(
//         creator.tenantId,
//         where,
//         pageSize,
//         (page - 1) * pageSize,
//       ),
//       walletTransactionRepository.countForReport(creator.tenantId, where),
//     ]);

//     const cashierIds = [
//       ...new Set(rows.map((r) => r.cashierId).filter(Boolean)),
//     ] as string[];
//     const reversedByIds = [
//       ...new Set(rows.map((r) => (r as any).reversedBy).filter(Boolean)),
//     ] as string[];
//     const allUserIds = [...new Set([...cashierIds, ...reversedByIds])];
//     const users = allUserIds.length
//       ? await User.findAll({ where: { id: allUserIds } })
//       : [];
//     const userMap = new Map(users.map((u) => [u.id, u.name]));

//     const locationIds = [...new Set(rows.map((r) => r.locationId))];
//     const locations = await Promise.all(
//       locationIds.map((id) =>
//         locationRepository.findByIdForTenant(creator.tenantId, id),
//       ),
//     );
//     const locationMap = new Map(
//       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
//     );

//     // NEW - which card / which customer each payment was for (display
//     // only). Wallet transaction -> card -> customer, all tenant-scoped,
//     // and a missing/unassigned card or customer just shows "—".
//     //
//     // A card's CURRENT customer is not always who paid: when a card is
//     // reset or recycled, card.customerId is cleared and the card can go
//     // to someone else. Every such reset writes a card_reset_logs row
//     // holding the customer it had until that moment, so for a payment
//     // made BEFORE a later reset, the owner at payment time is that log's
//     // previousCustomerId (the first reset after the payment); only a
//     // payment made after the card's last reset belongs to the current
//     // customer. Read-only - no schema change.
//     const cardIds = [
//       ...new Set(rows.map((r) => r.cardId).filter(Boolean)),
//     ] as string[];
//     const cards = cardIds.length
//       ? await Card.findAll({
//           where: { id: cardIds, tenantId: creator.tenantId },
//         })
//       : [];
//     const cardMap = new Map(cards.map((c) => [c.id, c]));
//     const resetLogs = cardIds.length
//       ? await CardResetLog.findAll({
//           where: { cardId: cardIds, tenantId: creator.tenantId },
//           order: [["createdAt", "ASC"]],
//         })
//       : [];
//     const resetsByCard = new Map<string, CardResetLog[]>();
//     for (const log of resetLogs) {
//       const list = resetsByCard.get(log.cardId) ?? [];
//       list.push(log);
//       resetsByCard.set(log.cardId, list);
//     }
//     const ownerAt = (cardId: string, paidAt: Date): string | null => {
//       const nextReset = (resetsByCard.get(cardId) ?? []).find(
//         (l) => new Date(l.createdAt).getTime() > new Date(paidAt).getTime(),
//       );
//       if (nextReset) return nextReset.previousCustomerId;
//       return cardMap.get(cardId)?.customerId ?? null;
//     };
//     const customerIds = [
//       ...new Set(
//         [
//           ...cards.map((c) => c.customerId),
//           ...resetLogs.map((l) => l.previousCustomerId),
//         ].filter(Boolean),
//       ),
//     ] as string[];
//     const customers = customerIds.length
//       ? await Customer.findAll({
//           where: { id: customerIds, tenantId: creator.tenantId },
//         })
//       : [];
//     const customerNameMap = new Map(customers.map((c) => [c.id, c.name]));

//     const detailedRows = await Promise.all(
//       rows.map(async (r) => {
//         const splits =
//           r.paymentMode === "MIXED"
//             ? await paymentSplitRepository.findByTransaction(
//                 creator.tenantId,
//                 r.id,
//               )
//             : [];
//         const card = r.cardId ? cardMap.get(r.cardId) : undefined;
//         const ownerId = r.cardId ? ownerAt(r.cardId, r.createdAt) : null;
//         return {
//           id: r.id,
//           createdAt: r.createdAt,
//           finalAmount: r.finalAmount,
//           amountMain: r.amountMain,
//           amountBonus: r.amountBonus,
//           paymentMode: r.paymentMode,
//           isReversed: (r as any).isReversed,
//           locationName: locationMap.get(r.locationId) ?? "—",
//           customerName: ownerId ? (customerNameMap.get(ownerId) ?? "—") : "—",
//           cardRfid: card?.rfidUid ?? "—",
//           cashierName: r.cashierId
//             ? (userMap.get(r.cashierId) ?? "Unknown")
//             : "System",
//           splits: splits.map((s) => ({
//             paymentMode: s.paymentMode,
//             amount: s.amount,
//           })),
//           reversal: (r as any).isReversed
//             ? {
//                 reason: (r as any).reversalReason,
//                 remarks: (r as any).reversalRemarks,
//                 reversedAt: (r as any).reversedAt,
//                 reversedByName: (r as any).reversedBy
//                   ? (userMap.get((r as any).reversedBy) ?? "Unknown")
//                   : null,
//               }
//             : null,
//         };
//       }),
//     );

//     const allMatching = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );
//     const byTender: Record<string, number> = { CASH: 0, CARD: 0, UPI: 0 };

//     for (const t of allMatching) {
//       if (t.paymentMode === "MIXED") {
//         const splits = await paymentSplitRepository.findByTransaction(
//           creator.tenantId,
//           t.id,
//         );
//         for (const s of splits) {
//           byTender[s.paymentMode] =
//             (byTender[s.paymentMode] ?? 0) + parseFloat(s.amount);
//         }
//       } else if (t.paymentMode) {
//         byTender[t.paymentMode] =
//           (byTender[t.paymentMode] ?? 0) + parseFloat(t.finalAmount);
//       }
//     }

//     const totalCollected = Object.values(byTender).reduce((a, b) => a + b, 0);
//     const transactionCount = allMatching.length;

//     const reversedCount = await walletTransactionRepository.countForReport(
//       creator.tenantId,
//       {
//         ...where,
//         isReversed: true,
//       },
//     );

//     // NEW - party payments (booking_payments) were never part of this
//     // report, so a day with a Rs.32,100 party showed only the card money.
//     // They are returned SEPARATELY (not mixed into the paginated card
//     // rows above, and not added into totalCollected, so every existing
//     // number keeps its meaning) and the screen shows them as their own
//     // block with a combined grand total.
//     // Same filters as the report: branch, cashier (= who took the
//     // payment) and payment mode. A "MIXED" filter can never match a party
//     // payment (they are always one mode), so it yields none.
//     const partyTenderFilter =
//       query.paymentMode === "CASH" ||
//       query.paymentMode === "CARD" ||
//       query.paymentMode === "UPI"
//         ? (query.paymentMode.toLowerCase() as "cash" | "card" | "upi")
//         : undefined;
//     const party =
//       query.paymentMode && !partyTenderFilter
//         ? null
//         : await getPartyCollection({
//             tenantId: creator.tenantId,
//             locationIds: locationFilter,
//             from: startDate,
//             to: endDate,
//             recordedBy: query.cashierId,
//             tender: partyTenderFilter,
//             withRows: true,
//           });
//     const partyTotal = party?.total ?? 0;

//     return {
//       party: {
//         total: partyTotal.toFixed(2),
//         count: party?.count ?? 0,
//         byTender: {
//           CASH: (party?.byTender.cash ?? 0).toFixed(2),
//           CARD: (party?.byTender.card ?? 0).toFixed(2),
//           UPI: (party?.byTender.upi ?? 0).toFixed(2),
//         },
//         reversedTotal: (party?.reversedTotal ?? 0).toFixed(2),
//         reversedCount: party?.reversedCount ?? 0,
//         // every payment in the range, newest last; voided ones flagged
//         payments: party?.rows ?? [],
//         // card money + party money, per mode and overall
//         grandTotal: (totalCollected + partyTotal).toFixed(2),
//         grandByTender: {
//           CASH: (byTender.CASH + (party?.byTender.cash ?? 0)).toFixed(2),
//           CARD: (byTender.CARD + (party?.byTender.card ?? 0)).toFixed(2),
//           UPI: (byTender.UPI + (party?.byTender.upi ?? 0)).toFixed(2),
//         },
//       },
//       summary: {
//         totalCollected: totalCollected.toFixed(2),
//         transactionCount,
//         averageTransaction:
//           transactionCount > 0
//             ? (totalCollected / transactionCount).toFixed(2)
//             : "0.00",
//         byTender: {
//           CASH: byTender.CASH.toFixed(2),
//           CARD: byTender.CARD.toFixed(2),
//           UPI: byTender.UPI.toFixed(2),
//         },
//         reversedCount,
//       },
//       transactions: detailedRows,
//       pagination: { page, pageSize, total },
//     };
//   }

//   async getLostCardReport(creator: CreatorContext, query: LostCardReportQuery) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );

//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 50;

//     const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
//     if (locationFilter) where.locationId = locationFilter;
//     if (query.reason) where.reason = query.reason;

//     const [rows, total] = await Promise.all([
//       cardReissueRepository.findForReport(
//         creator.tenantId,
//         where,
//         pageSize,
//         (page - 1) * pageSize,
//       ),
//       cardReissueRepository.countForReport(creator.tenantId, where),
//     ]);

//     const staffIds = [...new Set(rows.map((r) => r.reissuedBy))];
//     const customerIds = [...new Set(rows.map((r) => r.customerId))];
//     const [staff, customers] = await Promise.all([
//       staffIds.length
//         ? User.findAll({ where: { id: staffIds } })
//         : Promise.resolve([]),
//       customerIds.length
//         ? Customer.findAll({ where: { id: customerIds } })
//         : Promise.resolve([]),
//     ]);
//     const staffMap = new Map(staff.map((u) => [u.id, u.name]));
//     const customerMap = new Map(
//       customers.map((c) => [c.id, { name: c.name, phone: c.phone }]),
//     );

//     const locationIds = [...new Set(rows.map((r) => r.locationId))];
//     const locations = await Promise.all(
//       locationIds.map((id) =>
//         locationRepository.findByIdForTenant(creator.tenantId, id),
//       ),
//     );
//     const locationMap = new Map(
//       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
//     );

//     const feeTransactionIds = rows
//       .map((r) => r.feeTransactionId)
//       .filter(Boolean) as string[];
//     const feeTransactions = feeTransactionIds.length
//       ? await Promise.all(
//           feeTransactionIds.map((id) =>
//             walletTransactionRepository.findByIdForTenant(creator.tenantId, id),
//           ),
//         )
//       : [];
//     const feeTxMap = new Map(
//       feeTransactions.filter(Boolean).map((t) => [t!.id, t!]),
//     );

//     const detailedRows = await Promise.all(
//       rows.map(async (r) => {
//         const feeTx = r.feeTransactionId
//           ? feeTxMap.get(r.feeTransactionId)
//           : null;
//         const splits =
//           feeTx?.paymentMode === "MIXED"
//             ? await paymentSplitRepository.findByTransaction(
//                 creator.tenantId,
//                 feeTx.id,
//               )
//             : [];
//         return {
//           id: r.id,
//           createdAt: r.createdAt,
//           oldCardRfid: (r as any).oldCard?.rfidUid ?? "—",
//           newCardRfid: (r as any).newCard?.rfidUid ?? "—",
//           customerName: customerMap.get(r.customerId)?.name ?? "Unknown",
//           customerPhone: customerMap.get(r.customerId)?.phone ?? "—",
//           locationName: locationMap.get(r.locationId) ?? "—",
//           reissuedByName: staffMap.get(r.reissuedBy) ?? "Unknown",
//           reason: r.reason,
//           remarks: r.remarks,
//           feeAmount: feeTx?.finalAmount ?? "0.00",
//           feePaymentMode: feeTx?.paymentMode ?? null,
//           feeSplits: splits.map((s) => ({
//             paymentMode: s.paymentMode,
//             amount: s.amount,
//           })),
//           mainBalanceCarried: r.mainBalanceCarried,
//           bonusBalanceCarried: r.bonusBalanceCarried,
//           ticketBalanceCarried: r.ticketBalanceCarried,
//         };
//       }),
//     );

//     const allMatching = await cardReissueRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );
//     let totalFees = 0;
//     let totalBalanceProtected = 0;
//     const byReason: Record<string, number> = {
//       lost: 0,
//       damaged: 0,
//       stolen: 0,
//       other: 0,
//     };

//     for (const r of allMatching) {
//       byReason[r.reason] = (byReason[r.reason] ?? 0) + 1;
//       totalBalanceProtected +=
//         parseFloat(r.mainBalanceCarried) + parseFloat(r.bonusBalanceCarried);
//       if (r.feeTransactionId) {
//         const tx = await walletTransactionRepository.findByIdForTenant(
//           creator.tenantId,
//           r.feeTransactionId,
//         );
//         if (tx) totalFees += parseFloat(tx.finalAmount);
//       }
//     }

//     const totalReissues = allMatching.length;

//     return {
//       summary: {
//         totalReissues,
//         totalFeesCollected: totalFees.toFixed(2),
//         averageFee:
//           totalReissues > 0 ? (totalFees / totalReissues).toFixed(2) : "0.00",
//         totalBalanceProtected: totalBalanceProtected.toFixed(2),
//         byReason,
//       },
//       reissues: detailedRows,
//       pagination: { page, pageSize, total },
//     };
//   }

//   // NEW - Customer Activity / Balance Report. Grouped BY CUSTOMER (not
//   // by transaction), across ALL their transactions in the range,
//   // regardless of which card was used - a reissue mid-day shouldn't
//   // split a customer's day into two invisible halves. Pagination
//   // happens AFTER grouping, since the unit here is "a customer," not
//   // "a row."
//   // async getCustomerActivityReport(
//   //   creator: CreatorContext,
//   //   query: CustomerActivityReportQuery,
//   // ) {
//   //   const locationFilter = this.resolveLocationFilter(
//   //     creator,
//   //     query.locationId,
//   //   );
//   //   const startDate = new Date(`${query.startDate}T00:00:00`);
//   //   const endDate = new Date(`${query.endDate}T23:59:59`);
//   //   const page = query.page ?? 1;
//   //   const pageSize = query.pageSize ?? 25;

//   //   const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
//   //   if (locationFilter) where.locationId = locationFilter;

//   //   const emptyResult = {
//   //     summary: {
//   //       totalCustomers: 0,
//   //       totalRecharged: "0.00",
//   //       totalSpent: "0.00",
//   //       totalReversed: "0.00",
//   //       totalReissueFees: "0.00",
//   //     },
//   //     customers: [] as any[],
//   //     pagination: { page, pageSize, total: 0 },
//   //   };

//   //   const allTxs = await walletTransactionRepository.findAllForReport(
//   //     creator.tenantId,
//   //     where,
//   //   );
//   //   if (allTxs.length === 0) return emptyResult;

//   //   const cardIds = [...new Set(allTxs.map((t) => t.cardId))];
//   //   const cards = await Card.findAll({ where: { id: cardIds } });
//   //   const cardMap = new Map(cards.map((c) => [c.id, c]));

//   //   const customerIds = [
//   //     ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
//   //   ] as string[];
//   //   let matchedCustomers = customerIds.length
//   //     ? await Customer.findAll({ where: { id: customerIds } })
//   //     : [];
//   //   if (query.search) {
//   //     const term = query.search.toLowerCase();
//   //     matchedCustomers = matchedCustomers.filter(
//   //       (c) =>
//   //         (c.name ?? "").toLowerCase().includes(term) ||
//   //         (c.phone ?? "").includes(term),
//   //     );
//   //   }
//   //   const allowedCustomerIds = new Set(matchedCustomers.map((c) => c.id));
//   //   const customerMap = new Map(matchedCustomers.map((c) => [c.id, c]));
//   //   if (allowedCustomerIds.size === 0) return emptyResult;

//   //   const staffIds = [
//   //     ...new Set(allTxs.map((t) => t.cashierId).filter(Boolean)),
//   //   ] as string[];
//   //   const reversedByIds = [
//   //     ...new Set(allTxs.map((t) => (t as any).reversedBy).filter(Boolean)),
//   //   ] as string[];
//   //   const allUserIds = [...new Set([...staffIds, ...reversedByIds])];
//   //   const users = allUserIds.length
//   //     ? await User.findAll({ where: { id: allUserIds } })
//   //     : [];
//   //   const userMap = new Map(users.map((u) => [u.id, u.name]));

//   //   const groups = new Map<string, any>();
//   //   for (const t of allTxs) {
//   //     const card = cardMap.get(t.cardId);
//   //     if (!card || !card.customerId || !allowedCustomerIds.has(card.customerId))
//   //       continue;

//   //     if (!groups.has(card.customerId)) {
//   //       groups.set(card.customerId, {
//   //         customerId: card.customerId,
//   //         totalRecharged: 0,
//   //         totalSpent: 0,
//   //         totalReversed: 0,
//   //         totalReissueFees: 0,
//   //         ticketsWon: 0,
//   //         ticketsDeposited: 0,
//   //         transactionCount: 0,
//   //         lastActivityAt: t.createdAt,
//   //         cardsTouched: new Set<string>(),
//   //         rawTxs: [] as any[],
//   //       });
//   //     }
//   //     const g = groups.get(card.customerId);
//   //     g.transactionCount += 1;
//   //     g.cardsTouched.add(card.id);
//   //     if (new Date(t.createdAt) > new Date(g.lastActivityAt))
//   //       g.lastActivityAt = t.createdAt;

//   //     const finalAmount = parseFloat(t.finalAmount || "0");
//   //     if (t.type === "recharge") g.totalRecharged += finalAmount;
//   //     else if (t.type === "deduct") g.totalSpent += finalAmount;
//   //     else if (t.type === "reversal") g.totalReversed += finalAmount;
//   //     else if (t.type === "reissue_fee") g.totalReissueFees += finalAmount;
//   //     else if (t.type === "ticket_credit") g.ticketsWon += t.amountTickets || 0;
//   //     else if (t.type === "ticket_deposit")
//   //       g.ticketsDeposited += t.amountTickets || 0;

//   //     g.rawTxs.push(t);
//   //   }

//   //   let summaryRecharged = 0,
//   //     summarySpent = 0,
//   //     summaryReversed = 0,
//   //     summaryReissueFees = 0;
//   //   for (const g of groups.values()) {
//   //     summaryRecharged += g.totalRecharged;
//   //     summarySpent += g.totalSpent;
//   //     summaryReversed += g.totalReversed;
//   //     summaryReissueFees += g.totalReissueFees;
//   //   }

//   //   const allGroups = [...groups.values()].sort(
//   //     (a, b) =>
//   //       new Date(b.lastActivityAt).getTime() -
//   //       new Date(a.lastActivityAt).getTime(),
//   //   );
//   //   const total = allGroups.length;
//   //   const pageGroups = allGroups.slice((page - 1) * pageSize, page * pageSize);

//   //   // Splits/reversal detail only enriched for the CURRENT PAGE's
//   //   // transactions - doing this for every customer in the whole date
//   //   // range upfront would be wasteful for a busy day.
//   //   const customers = await Promise.all(
//   //     pageGroups.map(async (g) => {
//   //       const customer = customerMap.get(g.customerId);
//   //       const cardsTouched = [...g.cardsTouched]
//   //         .map((id) => cardMap.get(id))
//   //         .filter(Boolean) as any[];
//   //       const activeCard =
//   //         cardsTouched.find((c) => c.status === "active") ??
//   //         cardsTouched[cardsTouched.length - 1];

//   //       const sortedRaw = [...g.rawTxs].sort(
//   //         (a: any, b: any) =>
//   //           new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
//   //       );

//   //       const transactions = await Promise.all(
//   //         sortedRaw.map(async (t: any) => {
//   //           const card = cardMap.get(t.cardId);
//   //           const splits =
//   //             t.paymentMode === "MIXED"
//   //               ? await paymentSplitRepository.findByTransaction(
//   //                   creator.tenantId,
//   //                   t.id,
//   //                 )
//   //               : [];
//   //           return {
//   //             id: t.id,
//   //             createdAt: t.createdAt,
//   //             type: t.type,
//   //             cardRfid: card?.rfidUid ?? "—",
//   //             finalAmount: t.finalAmount,
//   //             amountMain: t.amountMain,
//   //             amountBonus: t.amountBonus,
//   //             amountTickets: t.amountTickets,
//   //             paymentMode: t.paymentMode,
//   //             splits: splits.map((s) => ({
//   //               paymentMode: s.paymentMode,
//   //               amount: s.amount,
//   //             })),
//   //             isReversed: t.isReversed,
//   //             cashierName: t.cashierId
//   //               ? (userMap.get(t.cashierId) ?? "Unknown")
//   //               : "System",
//   //             reversal: t.isReversed
//   //               ? {
//   //                   reason: t.reversalReason,
//   //                   remarks: t.reversalRemarks,
//   //                   reversedAt: t.reversedAt,
//   //                   reversedByName: t.reversedBy
//   //                     ? (userMap.get(t.reversedBy) ?? "Unknown")
//   //                     : null,
//   //                 }
//   //               : null,
//   //           };
//   //         }),
//   //       );

//   //       return {
//   //         customerId: g.customerId,
//   //         customerName: customer?.name ?? "Unknown",
//   //         customerPhone: customer?.phone ?? "—",
//   //         cardRfid: activeCard?.rfidUid ?? "—",
//   //         cardStatus: activeCard?.status ?? "unassigned",
//   //         currentMainBalance: activeCard?.mainBalance ?? "0.00",
//   //         currentBonusBalance: activeCard?.bonusBalance ?? "0.00",
//   //         currentTicketBalance: activeCard?.ticketBalance ?? 0,
//   //         totalRecharged: g.totalRecharged.toFixed(2),
//   //         totalSpent: g.totalSpent.toFixed(2),
//   //         totalReversed: g.totalReversed.toFixed(2),
//   //         totalReissueFees: g.totalReissueFees.toFixed(2),
//   //         ticketsWon: g.ticketsWon,
//   //         ticketsDeposited: g.ticketsDeposited,
//   //         transactionCount: g.transactionCount,
//   //         lastActivityAt: g.lastActivityAt,
//   //         multipleCardsUsed: cardsTouched.length > 1,
//   //         transactions,
//   //       };
//   //     }),
//   //   );

//   //   return {
//   //     summary: {
//   //       totalCustomers: total,
//   //       totalRecharged: summaryRecharged.toFixed(2),
//   //       totalSpent: summarySpent.toFixed(2),
//   //       totalReversed: summaryReversed.toFixed(2),
//   //       totalReissueFees: summaryReissueFees.toFixed(2),
//   //     },
//   //     customers,
//   //     pagination: { page, pageSize, total },
//   //   };
//   // }
//   async getCustomerActivityReport(
//     creator: CreatorContext,
//     query: CustomerActivityReportQuery,
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );
//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 25;

//     const emptyResult = {
//       summary: {
//         totalCustomers: 0,
//         totalRecharged: "0.00",
//         totalSpent: "0.00",
//         totalReversed: "0.00",
//         totalReissueFees: "0.00",
//       },
//       customers: [] as any[],
//       pagination: { page, pageSize, total: 0 },
//     };

//     // Tap-to-filter. A tapped RFID resolves to exactly one customer,
//     // bypassing the fuzzy name/phone search entirely - a wrong card
//     // scanned or a card with no customer both surface as an explicit
//     // tapError, rather than silently falling back to "show everyone,"
//     // which would be a confusing failure mode right at a cashier
//     // counter.
//     let tapFilterCustomerId: string | undefined;
//     if (query.rfidUid) {
//       const tappedCard = await Card.findOne({
//         where: { tenantId: creator.tenantId, rfidUid: query.rfidUid },
//       });
//       if (!tappedCard || !tappedCard.customerId) {
//         return {
//           ...emptyResult,
//           tapError: !tappedCard
//             ? "No card registered with this RFID"
//             : "This card isn't linked to a customer yet",
//         };
//       }
//       tapFilterCustomerId = tappedCard.customerId;
//     }

//     const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
//     if (locationFilter) where.locationId = locationFilter;

//     const allTxs = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );
//     if (allTxs.length === 0) return emptyResult;

//     const cardIds = [...new Set(allTxs.map((t) => t.cardId))];
//     const cards = await Card.findAll({ where: { id: cardIds } });
//     const cardMap = new Map(cards.map((c) => [c.id, c]));

//     // NEW - device batch-lookup, same pattern getTransactionHistory()
//     // already uses in card.service.ts. Without this, every play row
//     // shows a generic "Play / Deduction" label with no way to tell
//     // which physical machine it happened on.
//     const deviceIds = [
//       ...new Set(allTxs.map((t: any) => t.deviceId).filter(Boolean)),
//     ] as string[];
//     const devices = deviceIds.length
//       ? await Device.findAll({
//           where: { id: deviceIds },
//           attributes: ["id", "name", "machineNo"],
//         })
//       : [];
//     const deviceMap = new Map(devices.map((d) => [d.id, d]));

//     const customerIds = [
//       ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
//     ] as string[];
//     let matchedCustomers = customerIds.length
//       ? await Customer.findAll({ where: { id: customerIds } })
//       : [];

//     // Tap-filter takes priority over the text search box. If both are
//     // somehow present in one request, the tap wins - it's the more
//     // precise, deliberate action.
//     if (tapFilterCustomerId) {
//       matchedCustomers = matchedCustomers.filter(
//         (c) => c.id === tapFilterCustomerId,
//       );
//     } else if (query.search) {
//       const term = query.search.toLowerCase();
//       matchedCustomers = matchedCustomers.filter(
//         (c) =>
//           (c.name ?? "").toLowerCase().includes(term) ||
//           (c.phone ?? "").includes(term),
//       );
//     }
//     const allowedCustomerIds = new Set(matchedCustomers.map((c) => c.id));
//     const customerMap = new Map(matchedCustomers.map((c) => [c.id, c]));
//     if (allowedCustomerIds.size === 0) {
//       // A tap that resolved to a real customer with no transactions in
//       // this date range deserves a different message than a generic
//       // "no results" - the customer exists, they just didn't transact
//       // within the selected range.
//       if (tapFilterCustomerId) {
//         return {
//           ...emptyResult,
//           tapError: "No activity for this customer in the selected date range",
//         };
//       }
//       return emptyResult;
//     }

//     const staffIds = [
//       ...new Set(allTxs.map((t) => t.cashierId).filter(Boolean)),
//     ] as string[];
//     const reversedByIds = [
//       ...new Set(allTxs.map((t) => (t as any).reversedBy).filter(Boolean)),
//     ] as string[];
//     const allUserIds = [...new Set([...staffIds, ...reversedByIds])];
//     const users = allUserIds.length
//       ? await User.findAll({ where: { id: allUserIds } })
//       : [];
//     const userMap = new Map(users.map((u) => [u.id, u.name]));

//     const groups = new Map<string, any>();
//     for (const t of allTxs) {
//       const card = cardMap.get(t.cardId);
//       if (!card || !card.customerId || !allowedCustomerIds.has(card.customerId))
//         continue;

//       if (!groups.has(card.customerId)) {
//         groups.set(card.customerId, {
//           customerId: card.customerId,
//           totalRecharged: 0,
//           totalSpent: 0,
//           totalReversed: 0,
//           totalReissueFees: 0,
//           ticketsWon: 0,
//           ticketsDeposited: 0,
//           transactionCount: 0,
//           lastActivityAt: t.createdAt,
//           cardsTouched: new Set<string>(),
//           rawTxs: [] as any[],
//         });
//       }
//       const g = groups.get(card.customerId);
//       g.transactionCount += 1;
//       g.cardsTouched.add(card.id);
//       if (new Date(t.createdAt) > new Date(g.lastActivityAt))
//         g.lastActivityAt = t.createdAt;

//       const finalAmount = parseFloat(t.finalAmount || "0");
//       if (t.type === "recharge") g.totalRecharged += finalAmount;
//       else if (t.type === "deduct") g.totalSpent += finalAmount;
//       else if (t.type === "reversal") g.totalReversed += finalAmount;
//       else if (t.type === "reissue_fee") g.totalReissueFees += finalAmount;
//       else if (t.type === "ticket_credit") g.ticketsWon += t.amountTickets || 0;
//       else if (t.type === "ticket_deposit")
//         g.ticketsDeposited += t.amountTickets || 0;

//       g.rawTxs.push(t);
//     }

//     let summaryRecharged = 0,
//       summarySpent = 0,
//       summaryReversed = 0,
//       summaryReissueFees = 0;
//     for (const g of groups.values()) {
//       summaryRecharged += g.totalRecharged;
//       summarySpent += g.totalSpent;
//       summaryReversed += g.totalReversed;
//       summaryReissueFees += g.totalReissueFees;
//     }

//     const allGroups = [...groups.values()].sort(
//       (a, b) =>
//         new Date(b.lastActivityAt).getTime() -
//         new Date(a.lastActivityAt).getTime(),
//     );
//     const total = allGroups.length;
//     const pageGroups = allGroups.slice((page - 1) * pageSize, page * pageSize);

//     // Splits/reversal detail only enriched for the CURRENT PAGE's
//     // transactions - doing this for every customer in the whole date
//     // range upfront would be wasteful for a busy day.
//     const customers = await Promise.all(
//       pageGroups.map(async (g) => {
//         const customer = customerMap.get(g.customerId);
//         const cardsTouched = [...g.cardsTouched]
//           .map((id) => cardMap.get(id))
//           .filter(Boolean) as any[];
//         const activeCard =
//           cardsTouched.find((c) => c.status === "active") ??
//           cardsTouched[cardsTouched.length - 1];

//         const sortedRaw = [...g.rawTxs].sort(
//           (a: any, b: any) =>
//             new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
//         );

//         const transactions = await Promise.all(
//           sortedRaw.map(async (t: any) => {
//             const card = cardMap.get(t.cardId);
//             const splits =
//               t.paymentMode === "MIXED"
//                 ? await paymentSplitRepository.findByTransaction(
//                     creator.tenantId,
//                     t.id,
//                   )
//                 : [];
//             return {
//               id: t.id,
//               createdAt: t.createdAt,
//               type: t.type,
//               cardRfid: card?.rfidUid ?? "—",
//               finalAmount: t.finalAmount,
//               amountMain: t.amountMain,
//               amountBonus: t.amountBonus,
//               amountTickets: t.amountTickets,
//               paymentMode: t.paymentMode,
//               // NEW - which physical machine this play happened on,
//               // so the frontend can show the actual game name instead
//               // of a generic "Play / Deduction" label.
//               deviceName: t.deviceId
//                 ? (deviceMap.get(t.deviceId)?.name ?? "Unknown device")
//                 : null,
//               machineNo: t.deviceId
//                 ? (deviceMap.get(t.deviceId)?.machineNo ?? null)
//                 : null,
//               splits: splits.map((s) => ({
//                 paymentMode: s.paymentMode,
//                 amount: s.amount,
//               })),
//               isReversed: t.isReversed,
//               cashierName: t.cashierId
//                 ? (userMap.get(t.cashierId) ?? "Unknown")
//                 : "System",
//               reversal: t.isReversed
//                 ? {
//                     reason: t.reversalReason,
//                     remarks: t.reversalRemarks,
//                     reversedAt: t.reversedAt,
//                     reversedByName: t.reversedBy
//                       ? (userMap.get(t.reversedBy) ?? "Unknown")
//                       : null,
//                   }
//                 : null,
//             };
//           }),
//         );

//         return {
//           customerId: g.customerId,
//           customerName: customer?.name ?? "Unknown",
//           customerPhone: customer?.phone ?? "—",
//           cardRfid: activeCard?.rfidUid ?? "—",
//           cardStatus: activeCard?.status ?? "unassigned",
//           currentMainBalance: activeCard?.mainBalance ?? "0.00",
//           currentBonusBalance: activeCard?.bonusBalance ?? "0.00",
//           currentTicketBalance: activeCard?.ticketBalance ?? 0,
//           totalRecharged: g.totalRecharged.toFixed(2),
//           totalSpent: g.totalSpent.toFixed(2),
//           totalReversed: g.totalReversed.toFixed(2),
//           totalReissueFees: g.totalReissueFees.toFixed(2),
//           ticketsWon: g.ticketsWon,
//           ticketsDeposited: g.ticketsDeposited,
//           transactionCount: g.transactionCount,
//           lastActivityAt: g.lastActivityAt,
//           multipleCardsUsed: cardsTouched.length > 1,
//           transactions,
//         };
//       }),
//     );

//     return {
//       summary: {
//         totalCustomers: total,
//         totalRecharged: summaryRecharged.toFixed(2),
//         totalSpent: summarySpent.toFixed(2),
//         totalReversed: summaryReversed.toFixed(2),
//         totalReissueFees: summaryReissueFees.toFixed(2),
//       },
//       customers,
//       pagination: { page, pageSize, total },
//     };
//   }
//   // NEW - Customer Package Report. Full matching set fetched, then
//   // filtered/paginated in JS (same tradeoff already accepted elsewhere
//   // in this service) - simpler and correct when a package-type filter
//   // is applied, since that field lives on the associated Package row,
//   // not on customer_packages itself.
//   async getCustomerPackageReport(
//     creator: CreatorContext,
//     query: CustomerPackageReportQuery,
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );
//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 25;

//     const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
//     if (locationFilter) where.locationId = locationFilter;

//     const allRecords = await customerPackageRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );
//     const filtered = query.packageType
//       ? allRecords.filter((r: any) => r.Package?.type === query.packageType)
//       : allRecords;

//     const total = filtered.length;
//     if (total === 0) {
//       return {
//         summary: {
//           totalAssigned: 0,
//           totalRevenue: "0.00",
//           totalBonusCredited: "0.00",
//           byType: {},
//         },
//         assignments: [],
//         pagination: { page, pageSize, total: 0 },
//       };
//     }

//     const sorted = [...filtered].sort(
//       (a: any, b: any) =>
//         new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
//     );
//     const pageRecords = sorted.slice((page - 1) * pageSize, page * pageSize);

//     const customerIds = [...new Set(pageRecords.map((r: any) => r.customerId))];
//     const cardIds = [
//       ...new Set(pageRecords.map((r: any) => r.cardId).filter(Boolean)),
//     ];
//     const staffIds = [
//       ...new Set(pageRecords.map((r: any) => r.assignedBy).filter(Boolean)),
//     ];
//     const locationIds = [...new Set(pageRecords.map((r: any) => r.locationId))];

//     const [customers, cards, staff, locations] = await Promise.all([
//       customerIds.length
//         ? Customer.findAll({ where: { id: customerIds } })
//         : Promise.resolve([]),
//       cardIds.length
//         ? Card.findAll({ where: { id: cardIds } })
//         : Promise.resolve([]),
//       staffIds.length
//         ? User.findAll({ where: { id: staffIds } })
//         : Promise.resolve([]),
//       Promise.all(
//         locationIds.map((id: string) =>
//           locationRepository.findByIdForTenant(creator.tenantId, id),
//         ),
//       ),
//     ]);
//     const customerMap = new Map(customers.map((c) => [c.id, c]));
//     const cardMap = new Map(cards.map((c) => [c.id, c]));
//     const staffMap = new Map(staff.map((u) => [u.id, u.name]));
//     const locationMap = new Map(
//       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
//     );

//     const assignments = pageRecords.map((r: any) => ({
//       id: r.id,
//       createdAt: r.createdAt,
//       packageName: r.Package?.name ?? "Unknown",
//       packageType: r.Package?.type ?? "other",
//       customerName: customerMap.get(r.customerId)?.name ?? "Unknown",
//       customerPhone: customerMap.get(r.customerId)?.phone ?? "—",
//       cardRfid: r.cardId ? (cardMap.get(r.cardId)?.rfidUid ?? "—") : "—",
//       locationName: locationMap.get(r.locationId) ?? "—",
//       assignedByName: r.assignedBy
//         ? (staffMap.get(r.assignedBy) ?? "Unknown")
//         : "System",
//       amountPaid: r.amountPaid,
//       bonusCredited: r.bonusCredited,
//       guestCount: r.guestCount,
//       durationHours: r.durationHours,
//       expiresAt: r.expiresAt,
//       status: r.status,
//     }));

//     let totalRevenue = 0,
//       totalBonus = 0;
//     const byType: Record<string, { count: number; revenue: number }> = {};
//     for (const r of filtered as any[]) {
//       totalRevenue += parseFloat(r.amountPaid || "0");
//       totalBonus += parseFloat(r.bonusCredited || "0");
//       const type = r.Package?.type ?? "other";
//       if (!byType[type]) byType[type] = { count: 0, revenue: 0 };
//       byType[type].count += 1;
//       byType[type].revenue += parseFloat(r.amountPaid || "0");
//     }
//     const byTypeFormatted = Object.fromEntries(
//       Object.entries(byType).map(([k, v]) => [
//         k,
//         { count: v.count, revenue: v.revenue.toFixed(2) },
//       ]),
//     );

//     return {
//       summary: {
//         totalAssigned: total,
//         totalRevenue: totalRevenue.toFixed(2),
//         totalBonusCredited: totalBonus.toFixed(2),
//         byType: byTypeFormatted,
//       },
//       assignments,
//       pagination: { page, pageSize, total },
//     };
//   }

//   // NEW - shows the full ticket story in one place: tickets credited
//   // (won on the machines, tap-to-add) AND tickets redeemed (spent at
//   // the prize counter). For every redeem row, resolves referenceId
//   // ("redemption-{id}") back to the real RedemptionItem rows, the
//   // same "follow the reference back to a real row" technique
//   // getLostCardReport already uses for feeTransactionId - so this
//   // shows the ACTUAL prizes given out, not just a ticket count.
//   async getTokenRedeemReport(
//     creator: CreatorContext,
//     query: TokenRedeemReportQuery,
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );

//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 50;

//     const where: any = {
//       type:
//         query.direction === "credit"
//           ? "ticket_credit"
//           : query.direction === "redeem"
//             ? "ticket_redeem"
//             : { [Op.in]: ["ticket_credit", "ticket_redeem"] },
//       createdAt: { [Op.between]: [startDate, endDate] },
//     };
//     if (locationFilter) where.locationId = locationFilter;

//     const [rows, total] = await Promise.all([
//       walletTransactionRepository.findForReport(
//         creator.tenantId,
//         where,
//         pageSize,
//         (page - 1) * pageSize,
//       ),
//       walletTransactionRepository.countForReport(creator.tenantId, where),
//     ]);

//     const cardIds = [...new Set(rows.map((r) => r.cardId))];
//     const cards = cardIds.length
//       ? await Card.findAll({ where: { id: cardIds } })
//       : [];
//     const cardMap = new Map(cards.map((c) => [c.id, c]));

//     const customerIds = [
//       ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
//     ] as string[];
//     const customers = customerIds.length
//       ? await Customer.findAll({ where: { id: customerIds } })
//       : [];
//     const customerMap = new Map(customers.map((c) => [c.id, c]));

//     const locationIds = [...new Set(rows.map((r) => r.locationId))];
//     const locations = await Promise.all(
//       locationIds.map((id) =>
//         locationRepository.findByIdForTenant(creator.tenantId, id),
//       ),
//     );
//     const locationMap = new Map(
//       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
//     );

//     const staffIds = [
//       ...new Set(rows.map((r) => r.cashierId).filter(Boolean)),
//     ] as string[];
//     const users = staffIds.length
//       ? await User.findAll({ where: { id: staffIds } })
//       : [];
//     const userMap = new Map(users.map((u) => [u.id, u.name]));

//     const redemptionIds = rows
//       .filter((r) => r.type === "ticket_redeem")
//       .map((r) => r.referenceId.replace("redemption-", ""));
//     const redemptionItems = redemptionIds.length
//       ? await RedemptionItem.findAll({
//           where: { redemptionId: { [Op.in]: redemptionIds } },
//         })
//       : [];
//     const itemsByRedemptionId = new Map<string, any[]>();
//     for (const item of redemptionItems as any[]) {
//       const list = itemsByRedemptionId.get(item.redemptionId) ?? [];
//       list.push(item);
//       itemsByRedemptionId.set(item.redemptionId, list);
//     }

//     const detailedRows = rows.map((r) => {
//       const card = cardMap.get(r.cardId);
//       const customer = card?.customerId
//         ? customerMap.get(card.customerId)
//         : null;
//       const redemptionId =
//         r.type === "ticket_redeem"
//           ? r.referenceId.replace("redemption-", "")
//           : null;
//       const prizes = redemptionId
//         ? (itemsByRedemptionId.get(redemptionId) ?? []).map((i: any) => ({
//             prizeName: i.prizeName,
//             qty: i.qty,
//             ticketCost: i.ticketCost,
//           }))
//         : [];

//       return {
//         id: r.id,
//         createdAt: r.createdAt,
//         type: r.type,
//         amountTickets: r.amountTickets,
//         balanceAfterTickets: r.balanceAfterTickets,
//         customerId: customer?.id ?? null,
//         customerName: customer?.name ?? "—",
//         customerPhone: customer?.phone ?? "—",
//         cardId: card?.id ?? null,
//         rfidUid: card?.rfidUid ?? "—",
//         locationName: locationMap.get(r.locationId) ?? "—",
//         staffName: r.cashierId
//           ? (userMap.get(r.cashierId) ?? "Unknown")
//           : "System",
//         prizes,
//       };
//     });

//     const allMatching = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );
//     const totalCredited = allMatching
//       .filter((r) => r.type === "ticket_credit")
//       .reduce((sum, r) => sum + r.amountTickets, 0);
//     const totalRedeemed = allMatching
//       .filter((r) => r.type === "ticket_redeem")
//       .reduce((sum, r) => sum + r.amountTickets, 0);

//     return {
//       summary: {
//         totalCredited,
//         totalRedeemed,
//         netTickets: totalCredited - totalRedeemed,
//         transactionCount: allMatching.length,
//       },
//       transactions: detailedRows,
//       pagination: { page, pageSize, total },
//     };
//   }

//   // NEW - shows BOTH halves of direct selling in one report: a prize
//   // handed over for cash instead of tickets, and a plain inventory
//   // item sold outright. Summary breaks revenue down by which of the
//   // two it actually came from, since that's what tells a manager
//   // whether this feature is mostly saving lost redemption sales,
//   // mostly moving inventory, or a genuine mix.
//   async getDirectSaleReport(
//     creator: CreatorContext,
//     query: DirectSaleReportQuery,
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );

//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 50;

//     const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
//     if (locationFilter) where.locationId = locationFilter;
//     if (query.paymentMode) where.paymentMode = query.paymentMode;

//     const itemInclude: any = { model: DirectSaleItem };
//     if (query.source === "prize") {
//       itemInclude.where = { prizeId: { [Op.ne]: null } };
//       itemInclude.required = true;
//     } else if (query.source === "inventory") {
//       itemInclude.where = { inventoryItemId: { [Op.ne]: null } };
//       itemInclude.required = true;
//     }

//     const [rows, total] = await Promise.all([
//       // FIXED - same typing gap as the count() call below: distinct
//       // is a valid Sequelize findAll() option at runtime, but this
//       // model's generated FindOptions type doesn't include it either.
//       DirectSale.findAll({
//         where,
//         include: [itemInclude],
//         order: [["createdAt", "DESC"]],
//         limit: pageSize,
//         offset: (page - 1) * pageSize,
//         distinct: true,
//       } as any),
//       // FIXED - distinct/col are valid Sequelize count() options at
//       // runtime, but this model's generated TypeScript typings
//       // (InferAttributes-based) don't include them in the count-
//       // specific options type, causing a compile error. Same "cast
//       // past a typing gap Sequelize itself doesn't fully cover"
//       // pattern already used elsewhere in this codebase.
//       DirectSale.count({
//         where,
//         include: query.source ? [{ ...itemInclude, attributes: [] }] : [],
//         distinct: true,
//         col: "id",
//       } as any),
//     ]);

//     const customerIds = [
//       ...new Set(rows.map((r: any) => r.customerId).filter(Boolean)),
//     ] as string[];
//     const customers = customerIds.length
//       ? await Customer.findAll({ where: { id: customerIds } })
//       : [];
//     const customerMap = new Map(customers.map((c) => [c.id, c]));

//     const cashierIds = [
//       ...new Set(rows.map((r: any) => r.cashierId)),
//     ] as string[];
//     const users = cashierIds.length
//       ? await User.findAll({ where: { id: cashierIds } })
//       : [];
//     const userMap = new Map(users.map((u) => [u.id, u.name]));

//     const locationIds = [...new Set(rows.map((r: any) => r.locationId))];
//     const locations = await Promise.all(
//       locationIds.map((id) =>
//         locationRepository.findByIdForTenant(creator.tenantId, id),
//       ),
//     );
//     const locationMap = new Map(
//       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
//     );

//     const detailedRows = rows.map((r: any) => {
//       const customer = r.customerId ? customerMap.get(r.customerId) : null;
//       const items = (r.DirectSaleItems ?? []).map((i: any) => ({
//         itemName: i.itemName,
//         source: i.prizeId ? "prize" : "inventory",
//         qty: i.qty,
//         unitPrice: i.unitPrice,
//         lineTotal: i.lineTotal,
//       }));
//       return {
//         id: r.id,
//         createdAt: r.createdAt,
//         totalAmount: r.totalAmount,
//         paymentMode: r.paymentMode,
//         receiptNumber: r.receiptNumber,
//         notes: r.notes,
//         customerId: r.customerId,
//         customerName: customer?.name ?? null,
//         customerPhone: customer?.phone ?? null,
//         locationName: locationMap.get(r.locationId) ?? "—",
//         cashierName: userMap.get(r.cashierId) ?? "Unknown",
//         items,
//       };
//     });

//     const allMatching = await DirectSale.findAll({
//       where,
//       include: [
//         query.source
//           ? { model: DirectSaleItem, where: itemInclude.where, required: true }
//           : { model: DirectSaleItem },
//       ],
//     });

//     let prizeRevenue = 0;
//     let inventoryRevenue = 0;
//     for (const sale of allMatching as any[]) {
//       for (const item of sale.DirectSaleItems ?? []) {
//         const lineTotal = parseFloat(item.lineTotal);
//         if (item.prizeId) prizeRevenue += lineTotal;
//         else inventoryRevenue += lineTotal;
//       }
//     }
//     const totalRevenue = allMatching.reduce(
//       (sum, r: any) => sum + parseFloat(r.totalAmount),
//       0,
//     );

//     return {
//       summary: {
//         saleCount: allMatching.length,
//         totalRevenue: totalRevenue.toFixed(2),
//         prizeRevenue: prizeRevenue.toFixed(2),
//         inventoryRevenue: inventoryRevenue.toFixed(2),
//         averageSale:
//           allMatching.length > 0
//             ? (totalRevenue / allMatching.length).toFixed(2)
//             : "0.00",
//       },
//       sales: detailedRows,
//       pagination: { page, pageSize, total },
//     };
//   }
//   // NEW - Card Reversal Report. Every transaction that has EVER been
//   // reversed, filtered by when the reversal itself happened
//   // (reversedAt), not when the original transaction happened - this
//   // is an audit trail of reversal ACTIVITY in the selected range, not
//   // "transactions from this range that later got reversed." Reuses
//   // walletTransactionRepository's generic report helpers, same as
//   // getPaymentReport above.
//   async getCardReversalReport(
//     creator: CreatorContext,
//     query: CardReversalReportQuery,
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );

//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 50;

//     const where: any = {
//       isReversed: true,
//       reversedAt: { [Op.between]: [startDate, endDate] },
//     };
//     if (locationFilter) where.locationId = locationFilter;
//     if (query.reason) where.reversalReason = query.reason;
//     if (query.reversedBy) where.reversedBy = query.reversedBy;

//     const [rows, total] = await Promise.all([
//       walletTransactionRepository.findForReport(
//         creator.tenantId,
//         where,
//         pageSize,
//         (page - 1) * pageSize,
//       ),
//       walletTransactionRepository.countForReport(creator.tenantId, where),
//     ]);

//     const cardIds = [...new Set(rows.map((r) => r.cardId))];
//     const cards = cardIds.length
//       ? await Card.findAll({ where: { id: cardIds } })
//       : [];
//     const cardMap = new Map(cards.map((c) => [c.id, c]));

//     const customerIds = [
//       ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
//     ] as string[];
//     const customers = customerIds.length
//       ? await Customer.findAll({ where: { id: customerIds } })
//       : [];
//     const customerMap = new Map(customers.map((c) => [c.id, c]));

//     const deviceIds = [
//       ...new Set(rows.map((r: any) => r.deviceId).filter(Boolean)),
//     ] as string[];
//     const devices = deviceIds.length
//       ? await Device.findAll({
//           where: { id: deviceIds },
//           attributes: ["id", "name", "machineNo"],
//         })
//       : [];
//     const deviceMap = new Map(devices.map((d) => [d.id, d]));

//     const reversedByIds = [
//       ...new Set(rows.map((r: any) => r.reversedBy).filter(Boolean)),
//     ] as string[];
//     const users = reversedByIds.length
//       ? await User.findAll({ where: { id: reversedByIds } })
//       : [];
//     const userMap = new Map(users.map((u) => [u.id, u.name]));

//     const locationIds = [...new Set(rows.map((r) => r.locationId))];
//     const locations = await Promise.all(
//       locationIds.map((id) =>
//         locationRepository.findByIdForTenant(creator.tenantId, id),
//       ),
//     );
//     const locationMap = new Map(
//       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
//     );

//     const detailedRows = rows.map((r: any) => {
//       const card = cardMap.get(r.cardId);
//       const customer = card?.customerId
//         ? customerMap.get(card.customerId)
//         : null;
//       const device = r.deviceId ? deviceMap.get(r.deviceId) : null;
//       return {
//         id: r.id,
//         originalType: r.type,
//         createdAt: r.createdAt,
//         finalAmount: r.finalAmount,
//         amountMain: r.amountMain,
//         amountBonus: r.amountBonus,
//         amountTickets: r.amountTickets,
//         cardRfid: card?.rfidUid ?? "—",
//         customerName: customer?.name ?? "Unknown",
//         customerPhone: customer?.phone ?? "—",
//         deviceName: device?.name ?? null,
//         machineNo: device?.machineNo ?? null,
//         locationName: locationMap.get(r.locationId) ?? "—",
//         reversalReason: r.reversalReason,
//         reversalRemarks: r.reversalRemarks,
//         reversedAt: r.reversedAt,
//         reversedByName: r.reversedBy
//           ? (userMap.get(r.reversedBy) ?? "Unknown")
//           : "Unknown",
//       };
//     });

//     // Summary reflects the FULL filtered range, same pattern every
//     // other report in this file follows.
//     const allMatching = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );
//     const byReason: Record<string, number> = {
//       wrong_package: 0,
//       cashier_error: 0,
//       customer_changed_mind: 0,
//       duplicate_charge: 0,
//       other: 0,
//     };
//     let totalAmountReversed = 0;
//     const byStaffCount = new Map<string, number>();
//     for (const t of allMatching as any[]) {
//       const reason = t.reversalReason ?? "other";
//       byReason[reason] = (byReason[reason] ?? 0) + 1;
//       totalAmountReversed += parseFloat(t.finalAmount || "0");
//       if (t.reversedBy) {
//         byStaffCount.set(
//           t.reversedBy,
//           (byStaffCount.get(t.reversedBy) ?? 0) + 1,
//         );
//       }
//     }
//     const staffIdsForSummary = [...byStaffCount.keys()];
//     const staffUsers = staffIdsForSummary.length
//       ? await User.findAll({ where: { id: staffIdsForSummary } })
//       : [];
//     const staffNameMap = new Map(staffUsers.map((u) => [u.id, u.name]));
//     const byStaff = [...byStaffCount.entries()]
//       .map(([id, count]) => ({
//         staffId: id,
//         staffName: staffNameMap.get(id) ?? "Unknown",
//         count,
//       }))
//       .sort((a, b) => b.count - a.count);

//     return {
//       summary: {
//         totalReversals: allMatching.length,
//         totalAmountReversed: totalAmountReversed.toFixed(2),
//         byReason,
//         byStaff,
//       },
//       reversals: detailedRows,
//       pagination: { page, pageSize, total },
//     };
//   }
//   // NEW - VIP Customer Report. Every customer currently flagged
//   // isVip: true (set by evaluateVipStatusWithinTransaction whenever a
//   // single recharge crosses the branch's vipThreshold), with their
//   // spending pattern over the selected date range. Location scoping
//   // filters WHICH customers show up (their registered branch), not
//   // which transactions count - a VIP customer's activity across any
//   // branch they've played at still shows in their own row.
//   async getVipCustomerReport(
//     creator: CreatorContext,
//     query: VipCustomerReportQuery,
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );
//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 25;

//     const customerWhere: any = { tenantId: creator.tenantId, isVip: true };
//     if (locationFilter) customerWhere.locationId = { [Op.in]: locationFilter };

//     let vipCustomers = await Customer.findAll({ where: customerWhere });

//     if (query.search) {
//       const term = query.search.toLowerCase();
//       vipCustomers = vipCustomers.filter(
//         (c) =>
//           (c.name ?? "").toLowerCase().includes(term) ||
//           (c.phone ?? "").includes(term),
//       );
//     }

//     const total = vipCustomers.length;
//     if (total === 0) {
//       return {
//         summary: {
//           totalVipCustomers: 0,
//           totalRechargedInRange: "0.00",
//           totalSpentInRange: "0.00",
//         },
//         customers: [],
//         pagination: { page, pageSize, total: 0 },
//       };
//     }

//     const sorted = [...vipCustomers].sort((a, b) =>
//       (a.name ?? "").localeCompare(b.name ?? ""),
//     );
//     const pageCustomers = sorted.slice((page - 1) * pageSize, page * pageSize);
//     const pageCustomerIds = pageCustomers.map((c) => c.id);

//     const cards = await Card.findAll({
//       where: { customerId: { [Op.in]: pageCustomerIds } },
//     });
//     const cardIds = cards.map((c) => c.id);
//     const cardsByCustomer = new Map<string, any[]>();
//     for (const c of cards) {
//       if (!c.customerId) continue;
//       const list = cardsByCustomer.get(c.customerId) ?? [];
//       list.push(c);
//       cardsByCustomer.set(c.customerId, list);
//     }

//     const txWhere: any = {
//       cardId: { [Op.in]: cardIds },
//       createdAt: { [Op.between]: [startDate, endDate] },
//     };
//     const txs = cardIds.length
//       ? await walletTransactionRepository.findAllForReport(
//           creator.tenantId,
//           txWhere,
//         )
//       : [];
//     const txsByCard = new Map<string, any[]>();
//     for (const t of txs) {
//       const list = txsByCard.get(t.cardId) ?? [];
//       list.push(t);
//       txsByCard.set(t.cardId, list);
//     }

//     const locationIds = [
//       ...new Set(pageCustomers.map((c) => c.locationId).filter(Boolean)),
//     ] as string[];
//     const locations = await Promise.all(
//       locationIds.map((id) =>
//         locationRepository.findByIdForTenant(creator.tenantId, id),
//       ),
//     );
//     const locationMap = new Map(
//       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
//     );

//     let summaryRecharged = 0;
//     let summarySpent = 0;

//     const customersResult = pageCustomers
//       .map((c) => {
//         const myCards = cardsByCustomer.get(c.id) ?? [];
//         const activeCard =
//           myCards.find((cc) => cc.status === "active") ??
//           myCards[myCards.length - 1];

//         let recharged = 0;
//         let spent = 0;
//         let lastActivityAt: Date | null = null;
//         for (const card of myCards) {
//           const cardTxs = txsByCard.get(card.id) ?? [];
//           for (const t of cardTxs) {
//             const amt = parseFloat(t.finalAmount || "0");
//             if (t.type === "recharge") recharged += amt;
//             else if (t.type === "deduct") spent += amt;
//             if (
//               !lastActivityAt ||
//               new Date(t.createdAt) > new Date(lastActivityAt)
//             ) {
//               lastActivityAt = t.createdAt;
//             }
//           }
//         }
//         summaryRecharged += recharged;
//         summarySpent += spent;

//         return {
//           customerId: c.id,
//           customerName: c.name,
//           customerPhone: c.phone,
//           locationName: c.locationId
//             ? (locationMap.get(c.locationId) ?? "—")
//             : "—",
//           cardRfid: activeCard?.rfidUid ?? "—",
//           currentMainBalance: activeCard?.mainBalance ?? "0.00",
//           currentBonusBalance: activeCard?.bonusBalance ?? "0.00",
//           currentTicketBalance: activeCard?.ticketBalance ?? 0,
//           totalRechargedInRange: recharged.toFixed(2),
//           totalSpentInRange: spent.toFixed(2),
//           lastActivityAt,
//         };
//       })
//       .sort(
//         (a, b) => Number(b.totalSpentInRange) - Number(a.totalSpentInRange),
//       );

//     return {
//       summary: {
//         totalVipCustomers: total,
//         totalRechargedInRange: summaryRecharged.toFixed(2),
//         totalSpentInRange: summarySpent.toFixed(2),
//       },
//       customers: customersResult,
//       pagination: { page, pageSize, total },
//     };
//   }
//   // NEW - Peak Hours Report. Groups every paid play by the hour of
//   // day it happened in, answering "when is the floor busiest" for
//   // staffing decisions. Scoped to type: "deduct" only (a play), not
//   // recharges/reversals - "when are people playing" is a different
//   // question from "when do we collect payments."
//   async getPeakHoursReport(
//     creator: CreatorContext,
//     query: { startDate: string; endDate: string; locationId?: string },
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );
//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);

//     const where: any = {
//       type: "deduct",
//       createdAt: { [Op.between]: [startDate, endDate] },
//     };
//     if (locationFilter) where.locationId = locationFilter;

//     const txs = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );

//     // 24 buckets, one per hour of day (0-23), aggregated across every
//     // day in the range - "6 PM is busy" regardless of which specific
//     // date it fell on.
//     const hourly = Array.from({ length: 24 }, (_, hour) => ({
//       hour,
//       totalPlays: 0,
//       totalRevenue: 0,
//     }));

//     for (const t of txs as any[]) {
//       // FIXED - was `new Date(t.createdAt).getHours()`, which reads
//       // the hour in the SERVER's own timezone (UTC on Railway), not
//       // IST - a 9 PM IST sale was bucketed as 3 PM, and anything in
//       // the first ~5.5 hours of the IST day rolled onto the wrong
//       // hour-of-day bucket entirely. istHour (date.util.ts) is the
//       // correct, IST-aware equivalent.
//       const hour = istHour(new Date(t.createdAt));
//       hourly[hour].totalPlays += 1;
//       hourly[hour].totalRevenue += parseFloat(t.finalAmount || "0");
//     }

//     const formatted = hourly.map((h) => ({
//       hour: h.hour,
//       label: this.formatHourLabel(h.hour),
//       totalPlays: h.totalPlays,
//       totalRevenue: Number(h.totalRevenue.toFixed(2)),
//     }));

//     const peakHour = [...formatted].sort(
//       (a, b) => b.totalPlays - a.totalPlays,
//     )[0];

//     // Also break down by day-of-week (0=Sunday...6=Saturday) - useful
//     // for "are weekends busier than weekdays" at a glance, without a
//     // separate endpoint.
//     const dayOfWeek = Array.from({ length: 7 }, (_, day) => ({
//       day,
//       label: [
//         "Sunday",
//         "Monday",
//         "Tuesday",
//         "Wednesday",
//         "Thursday",
//         "Friday",
//         "Saturday",
//       ][day],
//       totalPlays: 0,
//       totalRevenue: 0,
//     }));
//     for (const t of txs as any[]) {
//       // FIXED - was `new Date(t.createdAt).getDay()`, same UTC-vs-IST
//       // bug as the hourly bucketing above: a 1 AM IST Tuesday
//       // transaction is 7:30 PM UTC Monday, so getDay() was silently
//       // attributing early-morning sales to the PREVIOUS calendar day.
//       const day = istDayOfWeek(new Date(t.createdAt));
//       dayOfWeek[day].totalPlays += 1;
//       dayOfWeek[day].totalRevenue += parseFloat(t.finalAmount || "0");
//     }
//     const dayOfWeekFormatted = dayOfWeek.map((d) => ({
//       ...d,
//       totalRevenue: Number(d.totalRevenue.toFixed(2)),
//     }));

//     return {
//       summary: {
//         totalPlays: txs.length,
//         totalRevenue: Number(
//           (txs as any[])
//             .reduce((sum, t) => sum + parseFloat(t.finalAmount || "0"), 0)
//             .toFixed(2),
//         ),
//         peakHour: peakHour
//           ? { label: peakHour.label, totalPlays: peakHour.totalPlays }
//           : null,
//       },
//       hourly: formatted,
//       dayOfWeek: dayOfWeekFormatted,
//     };
//   }

//   private formatHourLabel(hour: number): string {
//     const period = hour < 12 ? "AM" : "PM";
//     const display = hour % 12 === 0 ? 12 : hour % 12;
//     return `${display} ${period}`;
//   }
//   // NEW - Staff Performance Report. Aggregates every staff-initiated
//   // transaction (cashierId present - excludes system-generated
//   // "deduct" rows from device taps, which have no cashier) by who
//   // processed it. Pagination is over the STAFF list, not raw
//   // transactions - same reasoning as Game Report's per-device
//   // pagination: the aggregated array is bounded by staff count (tens,
//   // not thousands), so slicing in memory after one query is both
//   // correct and cheap.
//   async getStaffPerformanceReport(
//     creator: CreatorContext,
//     query: StaffPerformanceReportQuery,
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );
//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 25;

//     const emptyResult = {
//       summary: { totalStaff: 0, totalCollection: "0.00", totalTransactions: 0 },
//       staff: [] as any[],
//       pagination: { total: 0, page, pageSize, totalPages: 1 },
//     };

//     const where: any = {
//       cashierId: { [Op.ne]: null },
//       createdAt: { [Op.between]: [startDate, endDate] },
//     };
//     if (locationFilter) where.locationId = locationFilter;

//     const txs = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );

//     // Separately fetch reversals PERFORMED by staff in this range -
//     // a different action (reversedBy) from the transactions above
//     // (cashierId), so it needs its own query rather than being
//     // folded into the same where clause.
//     const reversalWhere: any = {
//       isReversed: true,
//       reversedBy: { [Op.ne]: null },
//       reversedAt: { [Op.between]: [startDate, endDate] },
//     };
//     if (locationFilter) reversalWhere.locationId = locationFilter;
//     const reversalTxs = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       reversalWhere,
//     );

//     if (txs.length === 0 && reversalTxs.length === 0) return emptyResult;

//     const groups = new Map<string, any>();
//     const ensureGroup = (staffId: string, fallbackDate: Date) => {
//       if (!groups.has(staffId)) {
//         groups.set(staffId, {
//           staffId,
//           transactionCount: 0,
//           totalCollection: 0,
//           rechargeCount: 0,
//           rechargeAmount: 0,
//           reissueCount: 0,
//           reissueFeeAmount: 0,
//           ticketsAdded: 0,
//           reversalsPerformed: 0,
//           lastActivityAt: fallbackDate,
//         });
//       }
//       return groups.get(staffId);
//     };

//     for (const t of txs as any[]) {
//       const g = ensureGroup(t.cashierId, t.createdAt);
//       g.transactionCount += 1;
//       const amt = parseFloat(t.finalAmount || "0");
//       if (new Date(t.createdAt) > new Date(g.lastActivityAt)) {
//         g.lastActivityAt = t.createdAt;
//       }
//       if (t.type === "recharge") {
//         g.rechargeCount += 1;
//         g.rechargeAmount += amt;
//         g.totalCollection += amt;
//       } else if (t.type === "reissue_fee") {
//         g.reissueCount += 1;
//         g.reissueFeeAmount += amt;
//         g.totalCollection += amt;
//       } else if (t.type === "ticket_credit") {
//         g.ticketsAdded += t.amountTickets || 0;
//       }
//     }

//     for (const t of reversalTxs as any[]) {
//       const g = ensureGroup(t.reversedBy, t.reversedAt);
//       g.reversalsPerformed += 1;
//       if (new Date(t.reversedAt) > new Date(g.lastActivityAt)) {
//         g.lastActivityAt = t.reversedAt;
//       }
//     }

//     const staffIds = [...groups.keys()];
//     const users = staffIds.length
//       ? await User.findAll({ where: { id: staffIds } })
//       : [];
//     const userMap = new Map(users.map((u) => [u.id, u.name]));

//     const allStaff = [...groups.values()]
//       .map((g) => ({
//         staffId: g.staffId,
//         staffName: userMap.get(g.staffId) ?? "Unknown",
//         transactionCount: g.transactionCount,
//         totalCollection: Number(g.totalCollection.toFixed(2)),
//         rechargeCount: g.rechargeCount,
//         rechargeAmount: Number(g.rechargeAmount.toFixed(2)),
//         reissueCount: g.reissueCount,
//         reissueFeeAmount: Number(g.reissueFeeAmount.toFixed(2)),
//         ticketsAdded: g.ticketsAdded,
//         reversalsPerformed: g.reversalsPerformed,
//         lastActivityAt: g.lastActivityAt,
//       }))
//       .sort((a, b) => b.totalCollection - a.totalCollection);

//     const total = allStaff.length;
//     const totalPages = Math.max(1, Math.ceil(total / pageSize));
//     const staff = allStaff.slice((page - 1) * pageSize, page * pageSize);

//     return {
//       summary: {
//         totalStaff: allStaff.length,
//         totalCollection: allStaff
//           .reduce((sum, s) => sum + s.totalCollection, 0)
//           .toFixed(2),
//         totalTransactions: allStaff.reduce(
//           (sum, s) => sum + s.transactionCount,
//           0,
//         ),
//       },
//       staff,
//       pagination: { total, page, pageSize, totalPages },
//     };
//   }

//   // NEW - Branch Comparison Report. Every branch the caller can see
//   // (all branches tenant-wide for tenant_super_admin, only their
//   // assigned branches for location_admin), WITH zero-activity
//   // branches still included - a branch that genuinely had no plays
//   // this range is itself a useful signal, not something to silently
//   // omit from the comparison. Pagination is over the branch list,
//   // which for any real tenant is small (tens at most).
//   async getBranchComparisonReport(
//     creator: CreatorContext,
//     query: BranchComparisonReportQuery,
//   ) {
//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 25;

//     const locationWhere: any = { tenantId: creator.tenantId };
//     if (creator.role !== "tenant_super_admin") {
//       locationWhere.id = { [Op.in]: creator.locationIds };
//     }
//     const allLocations = await Location.findAll({ where: locationWhere });

//     if (allLocations.length === 0) {
//       return {
//         summary: { totalBranches: 0, totalRevenue: "0.00", totalPlays: 0 },
//         branches: [],
//         pagination: { total: 0, page, pageSize, totalPages: 1 },
//       };
//     }

//     const locationIds = allLocations.map((l) => l.id);
//     const where: any = {
//       locationId: { [Op.in]: locationIds },
//       createdAt: { [Op.between]: [startDate, endDate] },
//     };
//     const txs = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       where,
//     );

//     const stats = new Map<
//       string,
//       {
//         totalPlays: number;
//         totalRevenue: number;
//         totalRecharged: number;
//         uniqueCustomers: Set<string>;
//       }
//     >();
//     for (const loc of allLocations) {
//       stats.set(loc.id, {
//         totalPlays: 0,
//         totalRevenue: 0,
//         totalRecharged: 0,
//         uniqueCustomers: new Set(),
//       });
//     }
//     for (const t of txs as any[]) {
//       const s = stats.get(t.locationId);
//       if (!s) continue;
//       const amt = parseFloat(t.finalAmount || "0");
//       if (t.type === "deduct") {
//         s.totalPlays += 1;
//         s.totalRevenue += amt;
//         s.uniqueCustomers.add(t.cardId);
//       } else if (t.type === "recharge") {
//         s.totalRecharged += amt;
//       }
//     }

//     const allBranches = allLocations
//       .map((loc) => {
//         const s = stats.get(loc.id)!;
//         return {
//           locationId: loc.id,
//           locationName: loc.name,
//           totalPlays: s.totalPlays,
//           totalRevenue: Number(s.totalRevenue.toFixed(2)),
//           totalRecharged: Number(s.totalRecharged.toFixed(2)),
//           uniqueCustomers: s.uniqueCustomers.size,
//         };
//       })
//       .sort((a, b) => b.totalRevenue - a.totalRevenue);

//     const total = allBranches.length;
//     const totalPages = Math.max(1, Math.ceil(total / pageSize));
//     const branches = allBranches.slice((page - 1) * pageSize, page * pageSize);

//     return {
//       summary: {
//         totalBranches: allBranches.length,
//         totalRevenue: allBranches
//           .reduce((sum, b) => sum + b.totalRevenue, 0)
//           .toFixed(2),
//         totalPlays: allBranches.reduce((sum, b) => sum + b.totalPlays, 0),
//       },
//       branches,
//       pagination: { total, page, pageSize, totalPages },
//     };
//   }

//   // NEW - New vs Returning Customer Report. "New" means the
//   // customer's OWN account was created within the selected date
//   // range (Customer.createdAt) - not their first transaction, since
//   // a customer can be registered without immediately playing.
//   // "Returning" means they transacted in this range but their
//   // account predates it. This deliberately does NOT require a
//   // transaction to count as "new" - a walk-in who registers but
//   // hasn't recharged yet is still a genuinely new customer for
//   // growth-tracking purposes.
//   async getNewVsReturningReport(
//     creator: CreatorContext,
//     query: NewVsReturningReportQuery,
//   ) {
//     const locationFilter = this.resolveLocationFilter(
//       creator,
//       query.locationId,
//     );
//     const startDate = istStart(query.startDate);
//     const endDate = istEnd(query.endDate);
//     const page = query.page ?? 1;
//     const pageSize = query.pageSize ?? 25;

//     const customerWhere: any = { tenantId: creator.tenantId };
//     if (locationFilter) {
//       customerWhere.locationId = Array.isArray(locationFilter)
//         ? { [Op.in]: locationFilter }
//         : locationFilter;
//     }

//     const newCustomerWhere: any = {
//       ...customerWhere,
//       createdAt: { [Op.between]: [startDate, endDate] },
//     };
//     const newCustomers = await Customer.findAll({ where: newCustomerWhere });
//     const newCustomerIds = new Set(newCustomers.map((c) => c.id));

//     // Returning = transacted in range AND their account predates
//     // the range start. Found via transactions (not a customer-table
//     // date filter), since "returning" is inherently about ACTIVITY,
//     // not registration.
//     const txWhere: any = { createdAt: { [Op.between]: [startDate, endDate] } };
//     if (locationFilter) txWhere.locationId = locationFilter;
//     const txs = await walletTransactionRepository.findAllForReport(
//       creator.tenantId,
//       txWhere,
//     );

//     const cardIds = [...new Set(txs.map((t) => t.cardId))];
//     const cards = cardIds.length
//       ? await Card.findAll({ where: { id: cardIds } })
//       : [];
//     const cardMap = new Map(cards.map((c) => [c.id, c]));

//     const activeCustomerIds = new Set<string>();
//     for (const t of txs) {
//       const card = cardMap.get(t.cardId);
//       if (card?.customerId) activeCustomerIds.add(card.customerId);
//     }

//     const returningCustomerIds = [...activeCustomerIds].filter(
//       (id) => !newCustomerIds.has(id),
//     );
//     const returningCustomers = returningCustomerIds.length
//       ? await Customer.findAll({ where: { id: returningCustomerIds } })
//       : [];

//     // Per-customer transaction totals, needed for both segments'
//     // detail rows.
//     const spendByCustomer = new Map<
//       string,
//       { recharged: number; spent: number; lastActivityAt: Date }
//     >();
//     for (const t of txs) {
//       const card = cardMap.get(t.cardId);
//       if (!card?.customerId) continue;
//       if (!spendByCustomer.has(card.customerId)) {
//         spendByCustomer.set(card.customerId, {
//           recharged: 0,
//           spent: 0,
//           lastActivityAt: t.createdAt,
//         });
//       }
//       const s = spendByCustomer.get(card.customerId)!;
//       const amt = parseFloat(t.finalAmount || "0");
//       if (t.type === "recharge") s.recharged += amt;
//       else if (t.type === "deduct") s.spent += amt;
//       if (new Date(t.createdAt) > new Date(s.lastActivityAt)) {
//         s.lastActivityAt = t.createdAt;
//       }
//     }

//     const buildRow = (c: any, segment: "new" | "returning") => {
//       const s = spendByCustomer.get(c.id);
//       return {
//         customerId: c.id,
//         customerName: c.name,
//         customerPhone: c.phone,
//         segment,
//         registeredAt: c.createdAt,
//         totalRecharged: (s?.recharged ?? 0).toFixed(2),
//         totalSpent: (s?.spent ?? 0).toFixed(2),
//         lastActivityAt: s?.lastActivityAt ?? null,
//       };
//     };

//     let allRows = [
//       ...newCustomers.map((c) => buildRow(c, "new")),
//       ...returningCustomers.map((c) => buildRow(c, "returning")),
//     ];

//     if (query.segment) {
//       allRows = allRows.filter((r) => r.segment === query.segment);
//     }
//     allRows.sort(
//       (a, b) =>
//         new Date(b.lastActivityAt ?? b.registeredAt).getTime() -
//         new Date(a.lastActivityAt ?? a.registeredAt).getTime(),
//     );

//     const total = allRows.length;
//     const totalPages = Math.max(1, Math.ceil(total / pageSize));
//     const customers = allRows.slice((page - 1) * pageSize, page * pageSize);

//     return {
//       summary: {
//         totalNew: newCustomers.length,
//         totalReturning: returningCustomers.length,
//         newCustomerRevenue: newCustomers
//           .reduce((sum, c) => sum + (spendByCustomer.get(c.id)?.spent ?? 0), 0)
//           .toFixed(2),
//         returningCustomerRevenue: returningCustomers
//           .reduce((sum, c) => sum + (spendByCustomer.get(c.id)?.spent ?? 0), 0)
//           .toFixed(2),
//       },
//       customers,
//       pagination: { total, page, pageSize, totalPages },
//     };
//   }
// }

// export default new ReportService();

// export default new ReportService();
import { Op } from "sequelize";
import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
import paymentSplitRepository from "../repositories/paymentSplit.repository";
import cardReissueRepository from "../repositories/cardReissue.repository";
import customerPackageRepository from "../repositories/customerPackage.repository";
import { LocationRepository } from "../repositories/location.repository";
import Device from "../db/models/device";
import { istStart, istEnd, istHour, istDayOfWeek } from "../utils/date.util";
import { getPartyCollection } from "./partyCollection.service";

import { ForbiddenError } from "../utils/errors/app.error";
import User from "../db/models/user";
import Customer from "../db/models/customer";
import Card from "../db/models/card";
import CardResetLog from "../db/models/cardResetingLog";
import RedemptionItem from "../db/models/redemptionItem";
import DirectSale from "../db/models/directSale";
import DirectSaleItem from "../db/models/directSaleItem";
import PaymentSplit from "../db/models/paymentSplit";
import CardReissue from "../db/models/cardReissue";
import Location from "../db/models/location";
import CardRefund from "../db/models/cardRefund";
import {
  PaymentReportQuery,
  LostCardReportQuery,
  CustomerActivityReportQuery,
  CustomerPackageReportQuery,
  TokenRedeemReportQuery,
  DirectSaleReportQuery,
  CardReversalReportQuery,
  VipCustomerReportQuery,
  NewVsReturningReportQuery,
  BranchComparisonReportQuery,
  StaffPerformanceReportQuery,
} from "../dto/report.dto";

const locationRepository = new LocationRepository();

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

class ReportService {
  private resolveLocationFilter(
    creator: CreatorContext,
    requestedLocationId?: string,
  ): string[] | undefined {
    if (creator.role === "tenant_super_admin") {
      return requestedLocationId ? [requestedLocationId] : undefined;
    }
    if (
      requestedLocationId &&
      !creator.locationIds.includes(requestedLocationId)
    ) {
      throw new ForbiddenError(
        "You don't have access to that branch's reports",
      );
    }
    return creator.locationIds;
  }

  async getPaymentReport(creator: CreatorContext, query: PaymentReportQuery) {
    const locationFilter = this.resolveLocationFilter(
      creator,
      query.locationId,
    );

    const startDate = istStart(query.startDate);
    const endDate = istEnd(query.endDate);
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 50;

    const where: any = {
      type: "recharge",
      createdAt: { [Op.between]: [startDate, endDate] },
    };
    if (locationFilter) where.locationId = locationFilter;
    if (query.paymentMode) where.paymentMode = query.paymentMode;
    if (query.cashierId) where.cashierId = query.cashierId;
    if (!query.includeReversed) where.isReversed = false;

    const [rows, total] = await Promise.all([
      walletTransactionRepository.findForReport(
        creator.tenantId,
        where,
        pageSize,
        (page - 1) * pageSize,
      ),
      walletTransactionRepository.countForReport(creator.tenantId, where),
    ]);

    // MOVED UP (was fetched further down) - the online list below needs the
    // full result set before the card / customer lookups run.
    const allMatching = await walletTransactionRepository.findAllForReport(
      creator.tenantId,
      where,
    );
    // NEW - online (app / Razorpay) payments: no cashier is involved, so
    // nobody at the counter knows where this money came from. Newest first,
    // capped so a very long range cannot make the response huge (the totals
    // below always count every one).
    const ONLINE_LIST_CAP = 200;
    const onlineAll = allMatching.filter((t) => t.cashierId === null);
    const onlineListTxs = [...onlineAll]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )
      .slice(0, ONLINE_LIST_CAP);

    const cashierIds = [
      ...new Set(rows.map((r) => r.cashierId).filter(Boolean)),
    ] as string[];
    const reversedByIds = [
      ...new Set(rows.map((r) => (r as any).reversedBy).filter(Boolean)),
    ] as string[];
    const allUserIds = [...new Set([...cashierIds, ...reversedByIds])];
    const users = allUserIds.length
      ? await User.findAll({ where: { id: allUserIds } })
      : [];
    const userMap = new Map(users.map((u) => [u.id, u.name]));

    const locationIds = [
      ...new Set([...rows, ...onlineListTxs].map((r) => r.locationId)),
    ];
    const locations = await Promise.all(
      locationIds.map((id) =>
        locationRepository.findByIdForTenant(creator.tenantId, id),
      ),
    );
    const locationMap = new Map(
      locations.filter(Boolean).map((l) => [l!.id, l!.name]),
    );

    // NEW - which card / which customer each payment was for (display
    // only). Wallet transaction -> card -> customer, all tenant-scoped,
    // and a missing/unassigned card or customer just shows "—".
    //
    // A card's CURRENT customer is not always who paid: when a card is
    // reset or recycled, card.customerId is cleared and the card can go
    // to someone else. Every such reset writes a card_reset_logs row
    // holding the customer it had until that moment, so for a payment
    // made BEFORE a later reset, the owner at payment time is that log's
    // previousCustomerId (the first reset after the payment); only a
    // payment made after the card's last reset belongs to the current
    // customer. Read-only - no schema change.
    const cardIds = [
      ...new Set(
        [...rows, ...onlineListTxs].map((r) => r.cardId).filter(Boolean),
      ),
    ] as string[];
    const cards = cardIds.length
      ? await Card.findAll({
          where: { id: cardIds, tenantId: creator.tenantId },
        })
      : [];
    const cardMap = new Map(cards.map((c) => [c.id, c]));
    const resetLogs = cardIds.length
      ? await CardResetLog.findAll({
          where: { cardId: cardIds, tenantId: creator.tenantId },
          order: [["createdAt", "ASC"]],
        })
      : [];
    const resetsByCard = new Map<string, CardResetLog[]>();
    for (const log of resetLogs) {
      const list = resetsByCard.get(log.cardId) ?? [];
      list.push(log);
      resetsByCard.set(log.cardId, list);
    }
    const ownerAt = (cardId: string, paidAt: Date): string | null => {
      const nextReset = (resetsByCard.get(cardId) ?? []).find(
        (l) => new Date(l.createdAt).getTime() > new Date(paidAt).getTime(),
      );
      if (nextReset) return nextReset.previousCustomerId;
      return cardMap.get(cardId)?.customerId ?? null;
    };
    const customerIds = [
      ...new Set(
        [
          ...cards.map((c) => c.customerId),
          ...resetLogs.map((l) => l.previousCustomerId),
        ].filter(Boolean),
      ),
    ] as string[];
    const customers = customerIds.length
      ? await Customer.findAll({
          where: { id: customerIds, tenantId: creator.tenantId },
        })
      : [];
    const customerNameMap = new Map(customers.map((c) => [c.id, c.name]));

    // NEW - for sales that were reversed: how the money was handed back (if
    // the cashier recorded it) and WHEN. Read-only lookup; a reversal with no
    // payout recorded simply has payout: null, exactly like before.
    const reversedIds = rows
      .filter((r) => (r as any).isReversed)
      .map((r) => r.id);
    const payoutRows = reversedIds.length
      ? await CardRefund.findAll({
          where: {
            tenantId: creator.tenantId,
            kind: "reversal_payout",
            originalTransactionId: reversedIds,
          },
          order: [["createdAt", "ASC"]],
        })
      : [];
    const payoutByTx = new Map(
      payoutRows.map((p) => [p.originalTransactionId as string, p]),
    );

    const detailedRows = await Promise.all(
      rows.map(async (r) => {
        const splits =
          r.paymentMode === "MIXED"
            ? await paymentSplitRepository.findByTransaction(
                creator.tenantId,
                r.id,
              )
            : [];
        const card = r.cardId ? cardMap.get(r.cardId) : undefined;
        const ownerId = r.cardId ? ownerAt(r.cardId, r.createdAt) : null;
        return {
          id: r.id,
          createdAt: r.createdAt,
          finalAmount: r.finalAmount,
          amountMain: r.amountMain,
          amountBonus: r.amountBonus,
          paymentMode: r.paymentMode,
          isReversed: (r as any).isReversed,
          locationName: locationMap.get(r.locationId) ?? "—",
          customerName: ownerId ? (customerNameMap.get(ownerId) ?? "—") : "—",
          cardRfid: card?.rfidUid ?? "—",
          cashierName: r.cashierId
            ? (userMap.get(r.cashierId) ?? "Unknown")
            : "System",
          splits: splits.map((s) => ({
            paymentMode: s.paymentMode,
            amount: s.amount,
          })),
          reversal: (r as any).isReversed
            ? {
                reason: (r as any).reversalReason,
                remarks: (r as any).reversalRemarks,
                reversedAt: (r as any).reversedAt,
                reversedByName: (r as any).reversedBy
                  ? (userMap.get((r as any).reversedBy) ?? "Unknown")
                  : null,
                // NEW - how the money was paid back + when (null = not recorded)
                payout: (() => {
                  const p = payoutByTx.get(r.id);
                  return p
                    ? {
                        refundNumber: p.refundNumber,
                        mode: p.refundMode,
                        amount: p.amount,
                        referenceNo: p.referenceNo,
                        paidAt: p.createdAt,
                        cashAgainstDigital: p.cashAgainstDigital,
                        cashKept: p.cashKept,
                      }
                    : null;
                })(),
              }
            : null,
        };
      }),
    );

    const byTender: Record<string, number> = { CASH: 0, CARD: 0, UPI: 0 };

    for (const t of allMatching) {
      if (t.paymentMode === "MIXED") {
        const splits = await paymentSplitRepository.findByTransaction(
          creator.tenantId,
          t.id,
        );
        for (const s of splits) {
          byTender[s.paymentMode] =
            (byTender[s.paymentMode] ?? 0) + parseFloat(s.amount);
        }
      } else if (t.paymentMode) {
        byTender[t.paymentMode] =
          (byTender[t.paymentMode] ?? 0) + parseFloat(t.finalAmount);
      }
    }

    const totalCollected = Object.values(byTender).reduce((a, b) => a + b, 0);
    const transactionCount = allMatching.length;

    const reversedCount = await walletTransactionRepository.countForReport(
      creator.tenantId,
      {
        ...where,
        isReversed: true,
      },
    );

    // NEW - party payments (booking_payments) were never part of this
    // report, so a day with a Rs.32,100 party showed only the card money.
    // They are returned SEPARATELY (not mixed into the paginated card
    // rows above, and not added into totalCollected, so every existing
    // number keeps its meaning) and the screen shows them as their own
    // block with a combined grand total.
    // Same filters as the report: branch, cashier (= who took the
    // payment) and payment mode. A "MIXED" filter can never match a party
    // payment (they are always one mode), so it yields none.
    const partyTenderFilter =
      query.paymentMode === "CASH" ||
      query.paymentMode === "CARD" ||
      query.paymentMode === "UPI"
        ? (query.paymentMode.toLowerCase() as "cash" | "card" | "upi")
        : undefined;
    const party =
      query.paymentMode && !partyTenderFilter
        ? null
        : await getPartyCollection({
            tenantId: creator.tenantId,
            locationIds: locationFilter,
            from: startDate,
            to: endDate,
            recordedBy: query.cashierId,
            tender: partyTenderFilter,
            withRows: true,
          });
    const partyTotal = party?.total ?? 0;

    // NEW - online money per tender (online payments are always a single
    // CARD or UPI tender, never MIXED). In-store = summary - online.
    const onlineByTender: Record<string, number> = { CASH: 0, CARD: 0, UPI: 0 };
    let onlineTotal = 0;
    for (const t of onlineAll) {
      const amt = parseFloat(t.finalAmount);
      onlineTotal += amt;
      if (t.paymentMode && t.paymentMode !== "MIXED") {
        onlineByTender[t.paymentMode] =
          (onlineByTender[t.paymentMode] ?? 0) + amt;
      }
    }
    const onlinePayments = onlineListTxs.map((t) => {
      const ownerId = t.cardId ? ownerAt(t.cardId, t.createdAt) : null;
      const original = (t as any).originalPaymentMode as string | null;
      return {
        id: t.id,
        createdAt: t.createdAt,
        amount: t.finalAmount,
        tender: t.paymentMode,
        // set when staff corrected the mode afterwards (e.g. UPI -> CARD)
        originalTender:
          original && original !== t.paymentMode ? original : null,
        customerName: ownerId ? (customerNameMap.get(ownerId) ?? "—") : "—",
        cardRfid: t.cardId ? (cardMap.get(t.cardId)?.rfidUid ?? "—") : "—",
        locationName: locationMap.get(t.locationId) ?? "—",
        isReversed: !!(t as any).isReversed,
      };
    });

    // ─────────────────────────────────────────────────────────────────
    // NEW - the two kinds of in-store money that were never in this report:
    //   * direct sales (a toy / water bottle sold outright), and
    //   * card replacement (reissue) fees - these are wallet transactions
    //     of type "reissue_fee", not "recharge", so the query above skips them.
    // Both are returned as their OWN blocks (like online / party above) and
    // folded into `overall`, so every existing number keeps its meaning and
    // "Total Collected" can finally match the EOD report and the shift total.
    // Same filters as the report: branch, cashier, payment mode, and the
    // "include reversed" switch (direct sales cannot be reversed).
    // Money is added up in whole paise so the totals never drift.
    // ─────────────────────────────────────────────────────────────────
    const SIDE_LIST_CAP = 200;
    const toPaise = (v: unknown) => Math.round((Number(v) || 0) * 100);
    const money = (paise: number) => (paise / 100).toFixed(2);
    const emptyTender = () =>
      ({ CASH: 0, CARD: 0, UPI: 0 }) as Record<string, number>;

    const dsWhere: any = {
      tenantId: creator.tenantId,
      createdAt: { [Op.between]: [startDate, endDate] },
    };
    if (locationFilter) dsWhere.locationId = locationFilter;
    if (query.paymentMode) dsWhere.paymentMode = query.paymentMode;
    if (query.cashierId) dsWhere.cashierId = query.cashierId;
    const directSalesAll = await DirectSale.findAll({
      where: dsWhere,
      order: [["createdAt", "DESC"]],
    });

    const reissueWhere: any = {
      type: "reissue_fee",
      createdAt: { [Op.between]: [startDate, endDate] },
    };
    if (locationFilter) reissueWhere.locationId = locationFilter;
    if (query.paymentMode) reissueWhere.paymentMode = query.paymentMode;
    if (query.cashierId) reissueWhere.cashierId = query.cashierId;
    if (!query.includeReversed) reissueWhere.isReversed = false;
    const reissueAll = (
      await walletTransactionRepository.findAllForReport(
        creator.tenantId,
        reissueWhere,
      )
    ).sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

    // One query for every split row of both kinds (a split sale has one row
    // per mode it was paid in).
    const splitsFor = async (
      ids: string[],
      sourceType: "direct_sale" | "wallet_transaction",
    ) => {
      const map = new Map<string, { paymentMode: string; amount: string }[]>();
      if (!ids.length) return map;
      const rowsS = await PaymentSplit.findAll({
        where: { tenantId: creator.tenantId, sourceType, transactionId: ids },
      });
      for (const r of rowsS) {
        const list = map.get(r.transactionId) ?? [];
        list.push({ paymentMode: r.paymentMode, amount: r.amount });
        map.set(r.transactionId, list);
      }
      return map;
    };
    const dsSplits = await splitsFor(
      directSalesAll.filter((d) => d.paymentMode === "MIXED").map((d) => d.id),
      "direct_sale",
    );
    const reissueSplits = await splitsFor(
      reissueAll.filter((t) => t.paymentMode === "MIXED").map((t) => t.id),
      "wallet_transaction",
    );

    const tenderPaise = (
      list: { paymentMode: string | null; amount: string; id: string }[],
      splitMap: Map<string, { paymentMode: string; amount: string }[]>,
    ) => {
      const acc = emptyTender();
      for (const t of list) {
        if (t.paymentMode === "MIXED") {
          for (const sp of splitMap.get(t.id) ?? []) {
            acc[sp.paymentMode] =
              (acc[sp.paymentMode] ?? 0) + toPaise(sp.amount);
          }
        } else if (t.paymentMode) {
          acc[t.paymentMode] = (acc[t.paymentMode] ?? 0) + toPaise(t.amount);
        }
      }
      return acc;
    };
    const dsTender = tenderPaise(
      directSalesAll.map((d) => ({
        id: d.id,
        paymentMode: d.paymentMode,
        amount: d.totalAmount,
      })),
      dsSplits,
    );
    const reissueTender = tenderPaise(
      reissueAll.map((t) => ({
        id: t.id,
        paymentMode: t.paymentMode,
        amount: t.finalAmount,
      })),
      reissueSplits,
    );
    const sumPaise = (m: Record<string, number>) =>
      Object.values(m).reduce((a, b) => a + b, 0);
    const tenderOut = (m: Record<string, number>) => ({
      CASH: money(m.CASH ?? 0),
      CARD: money(m.CARD ?? 0),
      UPI: money(m.UPI ?? 0),
    });

    // Rows shown in the two detail lists (newest first, capped).
    const dsList = directSalesAll.slice(0, SIDE_LIST_CAP);
    const reissueList = reissueAll.slice(0, SIDE_LIST_CAP);
    const dsItems = dsList.length
      ? await DirectSaleItem.findAll({
          where: { directSaleId: dsList.map((d) => d.id) },
        })
      : [];
    const itemsBySale = new Map<string, { name: string; qty: number }[]>();
    for (const it of dsItems) {
      const list = itemsBySale.get(it.directSaleId) ?? [];
      list.push({ name: it.itemName, qty: it.qty });
      itemsBySale.set(it.directSaleId, list);
    }
    const reissueRecords = reissueList.length
      ? await CardReissue.findAll({
          where: {
            tenantId: creator.tenantId,
            feeTransactionId: reissueList.map((t) => t.id),
          },
        })
      : [];
    const reissueByFee = new Map(
      reissueRecords.map((r) => [r.feeTransactionId as string, r]),
    );
    const sideCustomerIds = [
      ...new Set(reissueRecords.map((r) => r.customerId).filter(Boolean)),
    ] as string[];
    const sideCustomers = sideCustomerIds.length
      ? await Customer.findAll({
          where: { id: sideCustomerIds, tenantId: creator.tenantId },
        })
      : [];
    const sideCustomerName = new Map(sideCustomers.map((c) => [c.id, c.name]));
    const sideUserIds = [
      ...new Set(
        [
          ...dsList.map((d) => d.cashierId),
          ...reissueList.map((t) => t.cashierId),
        ].filter(Boolean),
      ),
    ] as string[];
    const sideUsers = sideUserIds.length
      ? await User.findAll({ where: { id: sideUserIds } })
      : [];
    const sideUserName = new Map(sideUsers.map((u) => [u.id, u.name]));
    const sideLocIds = [
      ...new Set(
        [...dsList, ...reissueList].map((r) => r.locationId).filter(Boolean),
      ),
    ] as string[];
    const sideLocs = await Promise.all(
      sideLocIds.map((id) =>
        locationRepository.findByIdForTenant(creator.tenantId, id),
      ),
    );
    const sideLocName = new Map(
      sideLocs.filter(Boolean).map((l) => [l!.id, l!.name]),
    );

    const directSaleBlock = {
      total: money(sumPaise(dsTender)),
      count: directSalesAll.length,
      byTender: tenderOut(dsTender),
      sales: dsList.map((d) => ({
        id: d.id,
        createdAt: d.createdAt,
        receiptNumber: d.receiptNumber,
        amount: d.totalAmount,
        paymentMode: d.paymentMode,
        // set when the mode was corrected afterwards
        originalPaymentMode:
          (d as any).originalPaymentMode &&
          (d as any).originalPaymentMode !== d.paymentMode
            ? (d as any).originalPaymentMode
            : null,
        splits: dsSplits.get(d.id) ?? [],
        items: itemsBySale.get(d.id) ?? [],
        cashierName: d.cashierId
          ? (sideUserName.get(d.cashierId) ?? "Unknown")
          : "System",
        locationName: sideLocName.get(d.locationId) ?? "—",
      })),
      listCapped: directSalesAll.length > SIDE_LIST_CAP,
    };
    const reissueBlock = {
      total: money(sumPaise(reissueTender)),
      count: reissueAll.length,
      byTender: tenderOut(reissueTender),
      fees: reissueList.map((t) => {
        const rec = reissueByFee.get(t.id);
        return {
          id: t.id,
          createdAt: t.createdAt,
          amount: t.finalAmount,
          paymentMode: t.paymentMode,
          splits: reissueSplits.get(t.id) ?? [],
          reason: rec?.reason ?? null,
          customerName: rec
            ? (sideCustomerName.get(rec.customerId) ?? "—")
            : "—",
          cashierName: t.cashierId
            ? (sideUserName.get(t.cashierId) ?? "Unknown")
            : "System",
          locationName: sideLocName.get(t.locationId) ?? "—",
          isReversed: !!(t as any).isReversed,
        };
      }),
      listCapped: reissueAll.length > SIDE_LIST_CAP,
    };

    // Everything that came in: card recharges (+ app) + party + direct sales
    // + card replacement fees. This is the number that should equal the EOD
    // "Gross collection" and the cashier's shift total.
    const overallTender = emptyTender();
    for (const m of ["CASH", "CARD", "UPI"]) {
      overallTender[m] =
        toPaise(byTender[m]) +
        toPaise(
          party?.byTender[m.toLowerCase() as "cash" | "card" | "upi"] ?? 0,
        ) +
        (dsTender[m] ?? 0) +
        (reissueTender[m] ?? 0);
    }

    // NEW - card balance refunds and pay-backs (with time) for the same
    // filters. Returned as its OWN block: totalCollected and every other
    // existing number keep their old meaning. A reversal itself already
    // leaves totalCollected (unless includeReversed), so only BALANCE
    // refunds are taken off in netAfterRefunds.
    const REFUND_LIST_CAP = 500;
    const refundWhere: any = {
      tenantId: creator.tenantId,
      createdAt: { [Op.between]: [startDate, endDate] },
      refundMode:
        query.paymentMode && query.paymentMode !== "MIXED"
          ? query.paymentMode
          : { [Op.ne]: "NONE" },
    };
    if (locationFilter) refundWhere.locationId = { [Op.in]: locationFilter };
    if (query.cashierId) refundWhere.createdBy = query.cashierId;
    const noRefunds = query.paymentMode === "MIXED";
    const emptyModes = () =>
      ({ CASH: 0, UPI: 0, CARD: 0, BANK: 0 }) as Record<string, number>;
    const refundBalance = { total: 0, count: 0, byMode: emptyModes() };
    const refundPayouts = { total: 0, count: 0, byMode: emptyModes() };
    let refundItems: any[] = [];
    let refundListCapped = false;
    if (!noRefunds) {
      const sums = (await CardRefund.findAll({
        where: refundWhere,
        attributes: [
          "kind",
          "refundMode",
          [
            CardRefund.sequelize!.fn(
              "SUM",
              CardRefund.sequelize!.col("amount"),
            ),
            "total",
          ],
          [
            CardRefund.sequelize!.fn("COUNT", CardRefund.sequelize!.col("id")),
            "n",
          ],
        ],
        group: ["kind", "refund_mode"],
        raw: true,
      })) as any[];
      for (const g of sums) {
        const bucket = g.kind === "balance" ? refundBalance : refundPayouts;
        const amt = Number(g.total) || 0;
        bucket.total += amt;
        bucket.count += Number(g.n) || 0;
        bucket.byMode[g.refundMode] = (bucket.byMode[g.refundMode] || 0) + amt;
      }
      const refundRows = await CardRefund.findAll({
        where: refundWhere,
        order: [["createdAt", "DESC"]],
        limit: REFUND_LIST_CAP + 1,
      });
      refundListCapped = refundRows.length > REFUND_LIST_CAP;
      const shown = refundRows.slice(0, REFUND_LIST_CAP);
      const rCardIds = [...new Set(shown.map((x) => x.cardId))];
      const rCustIds = [
        ...new Set(shown.map((x) => x.customerId).filter(Boolean)),
      ] as string[];
      const rUserIds = [
        ...new Set(shown.map((x) => x.createdBy).filter(Boolean)),
      ] as string[];
      const rLocIds = [...new Set(shown.map((x) => x.locationId))];
      const [rCards, rCusts, rUsers, rLocs] = await Promise.all([
        rCardIds.length
          ? Card.findAll({
              where: { id: rCardIds, tenantId: creator.tenantId },
              attributes: ["id", "rfidUid"],
            })
          : [],
        rCustIds.length
          ? Customer.findAll({
              where: { id: rCustIds, tenantId: creator.tenantId },
              attributes: ["id", "name"],
            })
          : [],
        rUserIds.length
          ? User.findAll({
              where: { id: rUserIds },
              attributes: ["id", "name"],
            })
          : [],
        rLocIds.length
          ? Location.findAll({
              where: { id: rLocIds, tenantId: creator.tenantId },
              attributes: ["id", "name"],
            })
          : [],
      ]);
      const rc = new Map(rCards.map((c) => [c.id, c.rfidUid]));
      const rcu = new Map(rCusts.map((c) => [c.id, c.name]));
      const ru = new Map(rUsers.map((u) => [u.id, u.name]));
      const rl = new Map(rLocs.map((l) => [l.id, l.name]));
      refundItems = shown.map((x) => ({
        id: x.id,
        refundNumber: x.refundNumber,
        kind: x.kind,
        createdAt: x.createdAt,
        amount: x.amount,
        refundMode: x.refundMode,
        referenceNo: x.referenceNo,
        reasonCode: x.reasonCode,
        remarks: x.remarks,
        cashAgainstDigital: x.cashAgainstDigital,
        cashKept: x.cashKept,
        originalTransactionId: x.originalTransactionId,
        cardRfid: rc.get(x.cardId) ?? "—",
        customerName: x.customerId ? (rcu.get(x.customerId) ?? "—") : "—",
        cashierName: x.createdBy
          ? (ru.get(x.createdBy) ?? "Unknown")
          : "System",
        locationName: rl.get(x.locationId) ?? "—",
      }));
    }
    const rfix = (o: Record<string, number>) => {
      const out: Record<string, string> = {};
      for (const k of Object.keys(o)) out[k] = o[k].toFixed(2);
      return out;
    };
    const refundsBlock = {
      items: refundItems,
      listCapped: refundListCapped,
      balance: {
        total: refundBalance.total.toFixed(2),
        count: refundBalance.count,
        byMode: rfix(refundBalance.byMode),
      },
      payouts: {
        total: refundPayouts.total.toFixed(2),
        count: refundPayouts.count,
        byMode: rfix(refundPayouts.byMode),
      },
      // null when reversed sales are included in totalCollected (they would
      // be counted twice); the screen then hides the net line.
      netAfterRefunds: query.includeReversed
        ? null
        : (totalCollected - refundBalance.total).toFixed(2),
    };

    return {
      refunds: refundsBlock,
      // NEW - direct sales + card replacement fees + the true overall total.
      // Separate keys, so nothing that already reads this response changes.
      directSale: directSaleBlock,
      reissue: reissueBlock,
      overall: {
        total: money(sumPaise(overallTender)),
        count:
          transactionCount +
          (party?.count ?? 0) +
          directSalesAll.length +
          reissueAll.length,
        byTender: tenderOut(overallTender),
      },
      // NEW - app / online payments, already counted inside summary.
      online: {
        total: onlineTotal.toFixed(2),
        count: onlineAll.length,
        byTender: {
          CASH: onlineByTender.CASH.toFixed(2),
          CARD: onlineByTender.CARD.toFixed(2),
          UPI: onlineByTender.UPI.toFixed(2),
        },
        payments: onlinePayments,
        listCapped: onlineAll.length > ONLINE_LIST_CAP,
      },
      party: {
        total: partyTotal.toFixed(2),
        count: party?.count ?? 0,
        byTender: {
          CASH: (party?.byTender.cash ?? 0).toFixed(2),
          CARD: (party?.byTender.card ?? 0).toFixed(2),
          UPI: (party?.byTender.upi ?? 0).toFixed(2),
        },
        reversedTotal: (party?.reversedTotal ?? 0).toFixed(2),
        reversedCount: party?.reversedCount ?? 0,
        // every payment in the range, newest last; voided ones flagged
        payments: party?.rows ?? [],
        // card money + party money, per mode and overall
        grandTotal: (totalCollected + partyTotal).toFixed(2),
        grandByTender: {
          CASH: (byTender.CASH + (party?.byTender.cash ?? 0)).toFixed(2),
          CARD: (byTender.CARD + (party?.byTender.card ?? 0)).toFixed(2),
          UPI: (byTender.UPI + (party?.byTender.upi ?? 0)).toFixed(2),
        },
      },
      summary: {
        totalCollected: totalCollected.toFixed(2),
        transactionCount,
        averageTransaction:
          transactionCount > 0
            ? (totalCollected / transactionCount).toFixed(2)
            : "0.00",
        byTender: {
          CASH: byTender.CASH.toFixed(2),
          CARD: byTender.CARD.toFixed(2),
          UPI: byTender.UPI.toFixed(2),
        },
        reversedCount,
      },
      transactions: detailedRows,
      pagination: { page, pageSize, total },
    };
  }

  async getLostCardReport(creator: CreatorContext, query: LostCardReportQuery) {
    const locationFilter = this.resolveLocationFilter(
      creator,
      query.locationId,
    );

    const startDate = istStart(query.startDate);
    const endDate = istEnd(query.endDate);
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 50;

    const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
    if (locationFilter) where.locationId = locationFilter;
    if (query.reason) where.reason = query.reason;

    const [rows, total] = await Promise.all([
      cardReissueRepository.findForReport(
        creator.tenantId,
        where,
        pageSize,
        (page - 1) * pageSize,
      ),
      cardReissueRepository.countForReport(creator.tenantId, where),
    ]);

    const staffIds = [...new Set(rows.map((r) => r.reissuedBy))];
    const customerIds = [...new Set(rows.map((r) => r.customerId))];
    const [staff, customers] = await Promise.all([
      staffIds.length
        ? User.findAll({ where: { id: staffIds } })
        : Promise.resolve([]),
      customerIds.length
        ? Customer.findAll({ where: { id: customerIds } })
        : Promise.resolve([]),
    ]);
    const staffMap = new Map(staff.map((u) => [u.id, u.name]));
    const customerMap = new Map(
      customers.map((c) => [c.id, { name: c.name, phone: c.phone }]),
    );

    const locationIds = [...new Set(rows.map((r) => r.locationId))];
    const locations = await Promise.all(
      locationIds.map((id) =>
        locationRepository.findByIdForTenant(creator.tenantId, id),
      ),
    );
    const locationMap = new Map(
      locations.filter(Boolean).map((l) => [l!.id, l!.name]),
    );

    const feeTransactionIds = rows
      .map((r) => r.feeTransactionId)
      .filter(Boolean) as string[];
    const feeTransactions = feeTransactionIds.length
      ? await Promise.all(
          feeTransactionIds.map((id) =>
            walletTransactionRepository.findByIdForTenant(creator.tenantId, id),
          ),
        )
      : [];
    const feeTxMap = new Map(
      feeTransactions.filter(Boolean).map((t) => [t!.id, t!]),
    );

    const detailedRows = await Promise.all(
      rows.map(async (r) => {
        const feeTx = r.feeTransactionId
          ? feeTxMap.get(r.feeTransactionId)
          : null;
        const splits =
          feeTx?.paymentMode === "MIXED"
            ? await paymentSplitRepository.findByTransaction(
                creator.tenantId,
                feeTx.id,
              )
            : [];
        return {
          id: r.id,
          createdAt: r.createdAt,
          oldCardRfid: (r as any).oldCard?.rfidUid ?? "—",
          newCardRfid: (r as any).newCard?.rfidUid ?? "—",
          customerName: customerMap.get(r.customerId)?.name ?? "Unknown",
          customerPhone: customerMap.get(r.customerId)?.phone ?? "—",
          locationName: locationMap.get(r.locationId) ?? "—",
          reissuedByName: staffMap.get(r.reissuedBy) ?? "Unknown",
          reason: r.reason,
          remarks: r.remarks,
          feeAmount: feeTx?.finalAmount ?? "0.00",
          feePaymentMode: feeTx?.paymentMode ?? null,
          feeSplits: splits.map((s) => ({
            paymentMode: s.paymentMode,
            amount: s.amount,
          })),
          mainBalanceCarried: r.mainBalanceCarried,
          bonusBalanceCarried: r.bonusBalanceCarried,
          ticketBalanceCarried: r.ticketBalanceCarried,
        };
      }),
    );

    const allMatching = await cardReissueRepository.findAllForReport(
      creator.tenantId,
      where,
    );
    let totalFees = 0;
    let totalBalanceProtected = 0;
    const byReason: Record<string, number> = {
      lost: 0,
      damaged: 0,
      stolen: 0,
      other: 0,
    };

    for (const r of allMatching) {
      byReason[r.reason] = (byReason[r.reason] ?? 0) + 1;
      totalBalanceProtected +=
        parseFloat(r.mainBalanceCarried) + parseFloat(r.bonusBalanceCarried);
      if (r.feeTransactionId) {
        const tx = await walletTransactionRepository.findByIdForTenant(
          creator.tenantId,
          r.feeTransactionId,
        );
        if (tx) totalFees += parseFloat(tx.finalAmount);
      }
    }

    const totalReissues = allMatching.length;

    return {
      summary: {
        totalReissues,
        totalFeesCollected: totalFees.toFixed(2),
        averageFee:
          totalReissues > 0 ? (totalFees / totalReissues).toFixed(2) : "0.00",
        totalBalanceProtected: totalBalanceProtected.toFixed(2),
        byReason,
      },
      reissues: detailedRows,
      pagination: { page, pageSize, total },
    };
  }

  // NEW - Customer Activity / Balance Report. Grouped BY CUSTOMER (not
  // by transaction), across ALL their transactions in the range,
  // regardless of which card was used - a reissue mid-day shouldn't
  // split a customer's day into two invisible halves. Pagination
  // happens AFTER grouping, since the unit here is "a customer," not
  // "a row."
  // async getCustomerActivityReport(
  //   creator: CreatorContext,
  //   query: CustomerActivityReportQuery,
  // ) {
  //   const locationFilter = this.resolveLocationFilter(
  //     creator,
  //     query.locationId,
  //   );
  //   const startDate = new Date(`${query.startDate}T00:00:00`);
  //   const endDate = new Date(`${query.endDate}T23:59:59`);
  //   const page = query.page ?? 1;
  //   const pageSize = query.pageSize ?? 25;

  //   const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
  //   if (locationFilter) where.locationId = locationFilter;

  //   const emptyResult = {
  //     summary: {
  //       totalCustomers: 0,
  //       totalRecharged: "0.00",
  //       totalSpent: "0.00",
  //       totalReversed: "0.00",
  //       totalReissueFees: "0.00",
  //     },
  //     customers: [] as any[],
  //     pagination: { page, pageSize, total: 0 },
  //   };

  //   const allTxs = await walletTransactionRepository.findAllForReport(
  //     creator.tenantId,
  //     where,
  //   );
  //   if (allTxs.length === 0) return emptyResult;

  //   const cardIds = [...new Set(allTxs.map((t) => t.cardId))];
  //   const cards = await Card.findAll({ where: { id: cardIds } });
  //   const cardMap = new Map(cards.map((c) => [c.id, c]));

  //   const customerIds = [
  //     ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
  //   ] as string[];
  //   let matchedCustomers = customerIds.length
  //     ? await Customer.findAll({ where: { id: customerIds } })
  //     : [];
  //   if (query.search) {
  //     const term = query.search.toLowerCase();
  //     matchedCustomers = matchedCustomers.filter(
  //       (c) =>
  //         (c.name ?? "").toLowerCase().includes(term) ||
  //         (c.phone ?? "").includes(term),
  //     );
  //   }
  //   const allowedCustomerIds = new Set(matchedCustomers.map((c) => c.id));
  //   const customerMap = new Map(matchedCustomers.map((c) => [c.id, c]));
  //   if (allowedCustomerIds.size === 0) return emptyResult;

  //   const staffIds = [
  //     ...new Set(allTxs.map((t) => t.cashierId).filter(Boolean)),
  //   ] as string[];
  //   const reversedByIds = [
  //     ...new Set(allTxs.map((t) => (t as any).reversedBy).filter(Boolean)),
  //   ] as string[];
  //   const allUserIds = [...new Set([...staffIds, ...reversedByIds])];
  //   const users = allUserIds.length
  //     ? await User.findAll({ where: { id: allUserIds } })
  //     : [];
  //   const userMap = new Map(users.map((u) => [u.id, u.name]));

  //   const groups = new Map<string, any>();
  //   for (const t of allTxs) {
  //     const card = cardMap.get(t.cardId);
  //     if (!card || !card.customerId || !allowedCustomerIds.has(card.customerId))
  //       continue;

  //     if (!groups.has(card.customerId)) {
  //       groups.set(card.customerId, {
  //         customerId: card.customerId,
  //         totalRecharged: 0,
  //         totalSpent: 0,
  //         totalReversed: 0,
  //         totalReissueFees: 0,
  //         ticketsWon: 0,
  //         ticketsDeposited: 0,
  //         transactionCount: 0,
  //         lastActivityAt: t.createdAt,
  //         cardsTouched: new Set<string>(),
  //         rawTxs: [] as any[],
  //       });
  //     }
  //     const g = groups.get(card.customerId);
  //     g.transactionCount += 1;
  //     g.cardsTouched.add(card.id);
  //     if (new Date(t.createdAt) > new Date(g.lastActivityAt))
  //       g.lastActivityAt = t.createdAt;

  //     const finalAmount = parseFloat(t.finalAmount || "0");
  //     if (t.type === "recharge") g.totalRecharged += finalAmount;
  //     else if (t.type === "deduct") g.totalSpent += finalAmount;
  //     else if (t.type === "reversal") g.totalReversed += finalAmount;
  //     else if (t.type === "reissue_fee") g.totalReissueFees += finalAmount;
  //     else if (t.type === "ticket_credit") g.ticketsWon += t.amountTickets || 0;
  //     else if (t.type === "ticket_deposit")
  //       g.ticketsDeposited += t.amountTickets || 0;

  //     g.rawTxs.push(t);
  //   }

  //   let summaryRecharged = 0,
  //     summarySpent = 0,
  //     summaryReversed = 0,
  //     summaryReissueFees = 0;
  //   for (const g of groups.values()) {
  //     summaryRecharged += g.totalRecharged;
  //     summarySpent += g.totalSpent;
  //     summaryReversed += g.totalReversed;
  //     summaryReissueFees += g.totalReissueFees;
  //   }

  //   const allGroups = [...groups.values()].sort(
  //     (a, b) =>
  //       new Date(b.lastActivityAt).getTime() -
  //       new Date(a.lastActivityAt).getTime(),
  //   );
  //   const total = allGroups.length;
  //   const pageGroups = allGroups.slice((page - 1) * pageSize, page * pageSize);

  //   // Splits/reversal detail only enriched for the CURRENT PAGE's
  //   // transactions - doing this for every customer in the whole date
  //   // range upfront would be wasteful for a busy day.
  //   const customers = await Promise.all(
  //     pageGroups.map(async (g) => {
  //       const customer = customerMap.get(g.customerId);
  //       const cardsTouched = [...g.cardsTouched]
  //         .map((id) => cardMap.get(id))
  //         .filter(Boolean) as any[];
  //       const activeCard =
  //         cardsTouched.find((c) => c.status === "active") ??
  //         cardsTouched[cardsTouched.length - 1];

  //       const sortedRaw = [...g.rawTxs].sort(
  //         (a: any, b: any) =>
  //           new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  //       );

  //       const transactions = await Promise.all(
  //         sortedRaw.map(async (t: any) => {
  //           const card = cardMap.get(t.cardId);
  //           const splits =
  //             t.paymentMode === "MIXED"
  //               ? await paymentSplitRepository.findByTransaction(
  //                   creator.tenantId,
  //                   t.id,
  //                 )
  //               : [];
  //           return {
  //             id: t.id,
  //             createdAt: t.createdAt,
  //             type: t.type,
  //             cardRfid: card?.rfidUid ?? "—",
  //             finalAmount: t.finalAmount,
  //             amountMain: t.amountMain,
  //             amountBonus: t.amountBonus,
  //             amountTickets: t.amountTickets,
  //             paymentMode: t.paymentMode,
  //             splits: splits.map((s) => ({
  //               paymentMode: s.paymentMode,
  //               amount: s.amount,
  //             })),
  //             isReversed: t.isReversed,
  //             cashierName: t.cashierId
  //               ? (userMap.get(t.cashierId) ?? "Unknown")
  //               : "System",
  //             reversal: t.isReversed
  //               ? {
  //                   reason: t.reversalReason,
  //                   remarks: t.reversalRemarks,
  //                   reversedAt: t.reversedAt,
  //                   reversedByName: t.reversedBy
  //                     ? (userMap.get(t.reversedBy) ?? "Unknown")
  //                     : null,
  //                 }
  //               : null,
  //           };
  //         }),
  //       );

  //       return {
  //         customerId: g.customerId,
  //         customerName: customer?.name ?? "Unknown",
  //         customerPhone: customer?.phone ?? "—",
  //         cardRfid: activeCard?.rfidUid ?? "—",
  //         cardStatus: activeCard?.status ?? "unassigned",
  //         currentMainBalance: activeCard?.mainBalance ?? "0.00",
  //         currentBonusBalance: activeCard?.bonusBalance ?? "0.00",
  //         currentTicketBalance: activeCard?.ticketBalance ?? 0,
  //         totalRecharged: g.totalRecharged.toFixed(2),
  //         totalSpent: g.totalSpent.toFixed(2),
  //         totalReversed: g.totalReversed.toFixed(2),
  //         totalReissueFees: g.totalReissueFees.toFixed(2),
  //         ticketsWon: g.ticketsWon,
  //         ticketsDeposited: g.ticketsDeposited,
  //         transactionCount: g.transactionCount,
  //         lastActivityAt: g.lastActivityAt,
  //         multipleCardsUsed: cardsTouched.length > 1,
  //         transactions,
  //       };
  //     }),
  //   );

  //   return {
  //     summary: {
  //       totalCustomers: total,
  //       totalRecharged: summaryRecharged.toFixed(2),
  //       totalSpent: summarySpent.toFixed(2),
  //       totalReversed: summaryReversed.toFixed(2),
  //       totalReissueFees: summaryReissueFees.toFixed(2),
  //     },
  //     customers,
  //     pagination: { page, pageSize, total },
  //   };
  // }
  async getCustomerActivityReport(
    creator: CreatorContext,
    query: CustomerActivityReportQuery,
  ) {
    const locationFilter = this.resolveLocationFilter(
      creator,
      query.locationId,
    );
    const startDate = istStart(query.startDate);
    const endDate = istEnd(query.endDate);
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 25;

    const emptyResult = {
      summary: {
        totalCustomers: 0,
        totalRecharged: "0.00",
        totalSpent: "0.00",
        totalReversed: "0.00",
        totalReissueFees: "0.00",
      },
      customers: [] as any[],
      pagination: { page, pageSize, total: 0 },
    };

    // Tap-to-filter. A tapped RFID resolves to exactly one customer,
    // bypassing the fuzzy name/phone search entirely - a wrong card
    // scanned or a card with no customer both surface as an explicit
    // tapError, rather than silently falling back to "show everyone,"
    // which would be a confusing failure mode right at a cashier
    // counter.
    let tapFilterCustomerId: string | undefined;
    if (query.rfidUid) {
      const tappedCard = await Card.findOne({
        where: { tenantId: creator.tenantId, rfidUid: query.rfidUid },
      });
      if (!tappedCard || !tappedCard.customerId) {
        return {
          ...emptyResult,
          tapError: !tappedCard
            ? "No card registered with this RFID"
            : "This card isn't linked to a customer yet",
        };
      }
      tapFilterCustomerId = tappedCard.customerId;
    }

    const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
    if (locationFilter) where.locationId = locationFilter;

    const allTxs = await walletTransactionRepository.findAllForReport(
      creator.tenantId,
      where,
    );
    if (allTxs.length === 0) return emptyResult;

    const cardIds = [...new Set(allTxs.map((t) => t.cardId))];
    const cards = await Card.findAll({ where: { id: cardIds } });
    const cardMap = new Map(cards.map((c) => [c.id, c]));

    // NEW - device batch-lookup, same pattern getTransactionHistory()
    // already uses in card.service.ts. Without this, every play row
    // shows a generic "Play / Deduction" label with no way to tell
    // which physical machine it happened on.
    const deviceIds = [
      ...new Set(allTxs.map((t: any) => t.deviceId).filter(Boolean)),
    ] as string[];
    const devices = deviceIds.length
      ? await Device.findAll({
          where: { id: deviceIds },
          attributes: ["id", "name", "machineNo"],
        })
      : [];
    const deviceMap = new Map(devices.map((d) => [d.id, d]));

    const customerIds = [
      ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
    ] as string[];
    let matchedCustomers = customerIds.length
      ? await Customer.findAll({ where: { id: customerIds } })
      : [];

    // Tap-filter takes priority over the text search box. If both are
    // somehow present in one request, the tap wins - it's the more
    // precise, deliberate action.
    if (tapFilterCustomerId) {
      matchedCustomers = matchedCustomers.filter(
        (c) => c.id === tapFilterCustomerId,
      );
    } else if (query.search) {
      const term = query.search.toLowerCase();
      matchedCustomers = matchedCustomers.filter(
        (c) =>
          (c.name ?? "").toLowerCase().includes(term) ||
          (c.phone ?? "").includes(term),
      );
    }
    const allowedCustomerIds = new Set(matchedCustomers.map((c) => c.id));
    const customerMap = new Map(matchedCustomers.map((c) => [c.id, c]));
    if (allowedCustomerIds.size === 0) {
      // A tap that resolved to a real customer with no transactions in
      // this date range deserves a different message than a generic
      // "no results" - the customer exists, they just didn't transact
      // within the selected range.
      if (tapFilterCustomerId) {
        return {
          ...emptyResult,
          tapError: "No activity for this customer in the selected date range",
        };
      }
      return emptyResult;
    }

    const staffIds = [
      ...new Set(allTxs.map((t) => t.cashierId).filter(Boolean)),
    ] as string[];
    const reversedByIds = [
      ...new Set(allTxs.map((t) => (t as any).reversedBy).filter(Boolean)),
    ] as string[];
    const allUserIds = [...new Set([...staffIds, ...reversedByIds])];
    const users = allUserIds.length
      ? await User.findAll({ where: { id: allUserIds } })
      : [];
    const userMap = new Map(users.map((u) => [u.id, u.name]));

    const groups = new Map<string, any>();
    for (const t of allTxs) {
      const card = cardMap.get(t.cardId);
      if (!card || !card.customerId || !allowedCustomerIds.has(card.customerId))
        continue;

      if (!groups.has(card.customerId)) {
        groups.set(card.customerId, {
          customerId: card.customerId,
          totalRecharged: 0,
          totalSpent: 0,
          totalReversed: 0,
          totalReissueFees: 0,
          ticketsWon: 0,
          ticketsDeposited: 0,
          transactionCount: 0,
          lastActivityAt: t.createdAt,
          cardsTouched: new Set<string>(),
          rawTxs: [] as any[],
        });
      }
      const g = groups.get(card.customerId);
      g.transactionCount += 1;
      g.cardsTouched.add(card.id);
      if (new Date(t.createdAt) > new Date(g.lastActivityAt))
        g.lastActivityAt = t.createdAt;

      const finalAmount = parseFloat(t.finalAmount || "0");
      if (t.type === "recharge") g.totalRecharged += finalAmount;
      else if (t.type === "deduct") g.totalSpent += finalAmount;
      else if (t.type === "reversal") g.totalReversed += finalAmount;
      else if (t.type === "reissue_fee") g.totalReissueFees += finalAmount;
      else if (t.type === "ticket_credit") g.ticketsWon += t.amountTickets || 0;
      else if (t.type === "ticket_deposit")
        g.ticketsDeposited += t.amountTickets || 0;

      g.rawTxs.push(t);
    }

    let summaryRecharged = 0,
      summarySpent = 0,
      summaryReversed = 0,
      summaryReissueFees = 0;
    for (const g of groups.values()) {
      summaryRecharged += g.totalRecharged;
      summarySpent += g.totalSpent;
      summaryReversed += g.totalReversed;
      summaryReissueFees += g.totalReissueFees;
    }

    const allGroups = [...groups.values()].sort(
      (a, b) =>
        new Date(b.lastActivityAt).getTime() -
        new Date(a.lastActivityAt).getTime(),
    );
    const total = allGroups.length;
    const pageGroups = allGroups.slice((page - 1) * pageSize, page * pageSize);

    // Splits/reversal detail only enriched for the CURRENT PAGE's
    // transactions - doing this for every customer in the whole date
    // range upfront would be wasteful for a busy day.
    const customers = await Promise.all(
      pageGroups.map(async (g) => {
        const customer = customerMap.get(g.customerId);
        const cardsTouched = [...g.cardsTouched]
          .map((id) => cardMap.get(id))
          .filter(Boolean) as any[];
        const activeCard =
          cardsTouched.find((c) => c.status === "active") ??
          cardsTouched[cardsTouched.length - 1];

        const sortedRaw = [...g.rawTxs].sort(
          (a: any, b: any) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );

        const transactions = await Promise.all(
          sortedRaw.map(async (t: any) => {
            const card = cardMap.get(t.cardId);
            const splits =
              t.paymentMode === "MIXED"
                ? await paymentSplitRepository.findByTransaction(
                    creator.tenantId,
                    t.id,
                  )
                : [];
            return {
              id: t.id,
              createdAt: t.createdAt,
              type: t.type,
              cardRfid: card?.rfidUid ?? "—",
              finalAmount: t.finalAmount,
              amountMain: t.amountMain,
              amountBonus: t.amountBonus,
              amountTickets: t.amountTickets,
              paymentMode: t.paymentMode,
              // NEW - which physical machine this play happened on,
              // so the frontend can show the actual game name instead
              // of a generic "Play / Deduction" label.
              deviceName: t.deviceId
                ? (deviceMap.get(t.deviceId)?.name ?? "Unknown device")
                : null,
              machineNo: t.deviceId
                ? (deviceMap.get(t.deviceId)?.machineNo ?? null)
                : null,
              splits: splits.map((s) => ({
                paymentMode: s.paymentMode,
                amount: s.amount,
              })),
              isReversed: t.isReversed,
              cashierName: t.cashierId
                ? (userMap.get(t.cashierId) ?? "Unknown")
                : "System",
              reversal: t.isReversed
                ? {
                    reason: t.reversalReason,
                    remarks: t.reversalRemarks,
                    reversedAt: t.reversedAt,
                    reversedByName: t.reversedBy
                      ? (userMap.get(t.reversedBy) ?? "Unknown")
                      : null,
                  }
                : null,
            };
          }),
        );

        return {
          customerId: g.customerId,
          customerName: customer?.name ?? "Unknown",
          customerPhone: customer?.phone ?? "—",
          cardRfid: activeCard?.rfidUid ?? "—",
          cardStatus: activeCard?.status ?? "unassigned",
          currentMainBalance: activeCard?.mainBalance ?? "0.00",
          currentBonusBalance: activeCard?.bonusBalance ?? "0.00",
          currentTicketBalance: activeCard?.ticketBalance ?? 0,
          totalRecharged: g.totalRecharged.toFixed(2),
          totalSpent: g.totalSpent.toFixed(2),
          totalReversed: g.totalReversed.toFixed(2),
          totalReissueFees: g.totalReissueFees.toFixed(2),
          ticketsWon: g.ticketsWon,
          ticketsDeposited: g.ticketsDeposited,
          transactionCount: g.transactionCount,
          lastActivityAt: g.lastActivityAt,
          multipleCardsUsed: cardsTouched.length > 1,
          transactions,
        };
      }),
    );

    return {
      summary: {
        totalCustomers: total,
        totalRecharged: summaryRecharged.toFixed(2),
        totalSpent: summarySpent.toFixed(2),
        totalReversed: summaryReversed.toFixed(2),
        totalReissueFees: summaryReissueFees.toFixed(2),
      },
      customers,
      pagination: { page, pageSize, total },
    };
  }
  // NEW - Customer Package Report. Full matching set fetched, then
  // filtered/paginated in JS (same tradeoff already accepted elsewhere
  // in this service) - simpler and correct when a package-type filter
  // is applied, since that field lives on the associated Package row,
  // not on customer_packages itself.
  async getCustomerPackageReport(
    creator: CreatorContext,
    query: CustomerPackageReportQuery,
  ) {
    const locationFilter = this.resolveLocationFilter(
      creator,
      query.locationId,
    );
    const startDate = istStart(query.startDate);
    const endDate = istEnd(query.endDate);
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 25;

    const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
    if (locationFilter) where.locationId = locationFilter;

    const allRecords = await customerPackageRepository.findAllForReport(
      creator.tenantId,
      where,
    );
    const filtered = query.packageType
      ? allRecords.filter((r: any) => r.Package?.type === query.packageType)
      : allRecords;

    const total = filtered.length;
    if (total === 0) {
      return {
        summary: {
          totalAssigned: 0,
          totalRevenue: "0.00",
          totalBonusCredited: "0.00",
          byType: {},
        },
        assignments: [],
        pagination: { page, pageSize, total: 0 },
      };
    }

    const sorted = [...filtered].sort(
      (a: any, b: any) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
    const pageRecords = sorted.slice((page - 1) * pageSize, page * pageSize);

    const customerIds = [...new Set(pageRecords.map((r: any) => r.customerId))];
    const cardIds = [
      ...new Set(pageRecords.map((r: any) => r.cardId).filter(Boolean)),
    ];
    const staffIds = [
      ...new Set(pageRecords.map((r: any) => r.assignedBy).filter(Boolean)),
    ];
    const locationIds = [...new Set(pageRecords.map((r: any) => r.locationId))];

    const [customers, cards, staff, locations] = await Promise.all([
      customerIds.length
        ? Customer.findAll({ where: { id: customerIds } })
        : Promise.resolve([]),
      cardIds.length
        ? Card.findAll({ where: { id: cardIds } })
        : Promise.resolve([]),
      staffIds.length
        ? User.findAll({ where: { id: staffIds } })
        : Promise.resolve([]),
      Promise.all(
        locationIds.map((id: string) =>
          locationRepository.findByIdForTenant(creator.tenantId, id),
        ),
      ),
    ]);
    const customerMap = new Map(customers.map((c) => [c.id, c]));
    const cardMap = new Map(cards.map((c) => [c.id, c]));
    const staffMap = new Map(staff.map((u) => [u.id, u.name]));
    const locationMap = new Map(
      locations.filter(Boolean).map((l) => [l!.id, l!.name]),
    );

    const assignments = pageRecords.map((r: any) => ({
      id: r.id,
      createdAt: r.createdAt,
      packageName: r.Package?.name ?? "Unknown",
      packageType: r.Package?.type ?? "other",
      customerName: customerMap.get(r.customerId)?.name ?? "Unknown",
      customerPhone: customerMap.get(r.customerId)?.phone ?? "—",
      cardRfid: r.cardId ? (cardMap.get(r.cardId)?.rfidUid ?? "—") : "—",
      locationName: locationMap.get(r.locationId) ?? "—",
      assignedByName: r.assignedBy
        ? (staffMap.get(r.assignedBy) ?? "Unknown")
        : "System",
      amountPaid: r.amountPaid,
      bonusCredited: r.bonusCredited,
      guestCount: r.guestCount,
      durationHours: r.durationHours,
      expiresAt: r.expiresAt,
      status: r.status,
    }));

    let totalRevenue = 0,
      totalBonus = 0;
    const byType: Record<string, { count: number; revenue: number }> = {};
    for (const r of filtered as any[]) {
      totalRevenue += parseFloat(r.amountPaid || "0");
      totalBonus += parseFloat(r.bonusCredited || "0");
      const type = r.Package?.type ?? "other";
      if (!byType[type]) byType[type] = { count: 0, revenue: 0 };
      byType[type].count += 1;
      byType[type].revenue += parseFloat(r.amountPaid || "0");
    }
    const byTypeFormatted = Object.fromEntries(
      Object.entries(byType).map(([k, v]) => [
        k,
        { count: v.count, revenue: v.revenue.toFixed(2) },
      ]),
    );

    return {
      summary: {
        totalAssigned: total,
        totalRevenue: totalRevenue.toFixed(2),
        totalBonusCredited: totalBonus.toFixed(2),
        byType: byTypeFormatted,
      },
      assignments,
      pagination: { page, pageSize, total },
    };
  }

  // NEW - shows the full ticket story in one place: tickets credited
  // (won on the machines, tap-to-add) AND tickets redeemed (spent at
  // the prize counter). For every redeem row, resolves referenceId
  // ("redemption-{id}") back to the real RedemptionItem rows, the
  // same "follow the reference back to a real row" technique
  // getLostCardReport already uses for feeTransactionId - so this
  // shows the ACTUAL prizes given out, not just a ticket count.
  async getTokenRedeemReport(
    creator: CreatorContext,
    query: TokenRedeemReportQuery,
  ) {
    const locationFilter = this.resolveLocationFilter(
      creator,
      query.locationId,
    );

    const startDate = istStart(query.startDate);
    const endDate = istEnd(query.endDate);
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 50;

    const where: any = {
      type:
        query.direction === "credit"
          ? "ticket_credit"
          : query.direction === "redeem"
            ? "ticket_redeem"
            : { [Op.in]: ["ticket_credit", "ticket_redeem"] },
      createdAt: { [Op.between]: [startDate, endDate] },
    };
    if (locationFilter) where.locationId = locationFilter;

    const [rows, total] = await Promise.all([
      walletTransactionRepository.findForReport(
        creator.tenantId,
        where,
        pageSize,
        (page - 1) * pageSize,
      ),
      walletTransactionRepository.countForReport(creator.tenantId, where),
    ]);

    const cardIds = [...new Set(rows.map((r) => r.cardId))];
    const cards = cardIds.length
      ? await Card.findAll({ where: { id: cardIds } })
      : [];
    const cardMap = new Map(cards.map((c) => [c.id, c]));

    const customerIds = [
      ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
    ] as string[];
    const customers = customerIds.length
      ? await Customer.findAll({ where: { id: customerIds } })
      : [];
    const customerMap = new Map(customers.map((c) => [c.id, c]));

    const locationIds = [...new Set(rows.map((r) => r.locationId))];
    const locations = await Promise.all(
      locationIds.map((id) =>
        locationRepository.findByIdForTenant(creator.tenantId, id),
      ),
    );
    const locationMap = new Map(
      locations.filter(Boolean).map((l) => [l!.id, l!.name]),
    );

    const staffIds = [
      ...new Set(rows.map((r) => r.cashierId).filter(Boolean)),
    ] as string[];
    const users = staffIds.length
      ? await User.findAll({ where: { id: staffIds } })
      : [];
    const userMap = new Map(users.map((u) => [u.id, u.name]));

    const redemptionIds = rows
      .filter((r) => r.type === "ticket_redeem")
      .map((r) => r.referenceId.replace("redemption-", ""));
    const redemptionItems = redemptionIds.length
      ? await RedemptionItem.findAll({
          where: { redemptionId: { [Op.in]: redemptionIds } },
        })
      : [];
    const itemsByRedemptionId = new Map<string, any[]>();
    for (const item of redemptionItems as any[]) {
      const list = itemsByRedemptionId.get(item.redemptionId) ?? [];
      list.push(item);
      itemsByRedemptionId.set(item.redemptionId, list);
    }

    const detailedRows = rows.map((r) => {
      const card = cardMap.get(r.cardId);
      const customer = card?.customerId
        ? customerMap.get(card.customerId)
        : null;
      const redemptionId =
        r.type === "ticket_redeem"
          ? r.referenceId.replace("redemption-", "")
          : null;
      const prizes = redemptionId
        ? (itemsByRedemptionId.get(redemptionId) ?? []).map((i: any) => ({
            prizeName: i.prizeName,
            qty: i.qty,
            ticketCost: i.ticketCost,
          }))
        : [];

      return {
        id: r.id,
        createdAt: r.createdAt,
        type: r.type,
        amountTickets: r.amountTickets,
        balanceAfterTickets: r.balanceAfterTickets,
        customerId: customer?.id ?? null,
        customerName: customer?.name ?? "—",
        customerPhone: customer?.phone ?? "—",
        cardId: card?.id ?? null,
        rfidUid: card?.rfidUid ?? "—",
        locationName: locationMap.get(r.locationId) ?? "—",
        staffName: r.cashierId
          ? (userMap.get(r.cashierId) ?? "Unknown")
          : "System",
        prizes,
      };
    });

    const allMatching = await walletTransactionRepository.findAllForReport(
      creator.tenantId,
      where,
    );
    const totalCredited = allMatching
      .filter((r) => r.type === "ticket_credit")
      .reduce((sum, r) => sum + r.amountTickets, 0);
    const totalRedeemed = allMatching
      .filter((r) => r.type === "ticket_redeem")
      .reduce((sum, r) => sum + r.amountTickets, 0);

    return {
      summary: {
        totalCredited,
        totalRedeemed,
        netTickets: totalCredited - totalRedeemed,
        transactionCount: allMatching.length,
      },
      transactions: detailedRows,
      pagination: { page, pageSize, total },
    };
  }

  // NEW - shows BOTH halves of direct selling in one report: a prize
  // handed over for cash instead of tickets, and a plain inventory
  // item sold outright. Summary breaks revenue down by which of the
  // two it actually came from, since that's what tells a manager
  // whether this feature is mostly saving lost redemption sales,
  // mostly moving inventory, or a genuine mix.
  async getDirectSaleReport(
    creator: CreatorContext,
    query: DirectSaleReportQuery,
  ) {
    const locationFilter = this.resolveLocationFilter(
      creator,
      query.locationId,
    );

    const startDate = istStart(query.startDate);
    const endDate = istEnd(query.endDate);
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 50;

    const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
    if (locationFilter) where.locationId = locationFilter;
    if (query.paymentMode) where.paymentMode = query.paymentMode;

    const itemInclude: any = { model: DirectSaleItem };
    if (query.source === "prize") {
      itemInclude.where = { prizeId: { [Op.ne]: null } };
      itemInclude.required = true;
    } else if (query.source === "inventory") {
      itemInclude.where = { inventoryItemId: { [Op.ne]: null } };
      itemInclude.required = true;
    }

    const [rows, total] = await Promise.all([
      // FIXED - same typing gap as the count() call below: distinct
      // is a valid Sequelize findAll() option at runtime, but this
      // model's generated FindOptions type doesn't include it either.
      DirectSale.findAll({
        where,
        include: [itemInclude],
        order: [["createdAt", "DESC"]],
        limit: pageSize,
        offset: (page - 1) * pageSize,
        distinct: true,
      } as any),
      // FIXED - distinct/col are valid Sequelize count() options at
      // runtime, but this model's generated TypeScript typings
      // (InferAttributes-based) don't include them in the count-
      // specific options type, causing a compile error. Same "cast
      // past a typing gap Sequelize itself doesn't fully cover"
      // pattern already used elsewhere in this codebase.
      DirectSale.count({
        where,
        include: query.source ? [{ ...itemInclude, attributes: [] }] : [],
        distinct: true,
        col: "id",
      } as any),
    ]);

    const customerIds = [
      ...new Set(rows.map((r: any) => r.customerId).filter(Boolean)),
    ] as string[];
    const customers = customerIds.length
      ? await Customer.findAll({ where: { id: customerIds } })
      : [];
    const customerMap = new Map(customers.map((c) => [c.id, c]));

    const cashierIds = [
      ...new Set(rows.map((r: any) => r.cashierId)),
    ] as string[];
    const users = cashierIds.length
      ? await User.findAll({ where: { id: cashierIds } })
      : [];
    const userMap = new Map(users.map((u) => [u.id, u.name]));

    const locationIds = [...new Set(rows.map((r: any) => r.locationId))];
    const locations = await Promise.all(
      locationIds.map((id) =>
        locationRepository.findByIdForTenant(creator.tenantId, id),
      ),
    );
    const locationMap = new Map(
      locations.filter(Boolean).map((l) => [l!.id, l!.name]),
    );

    const detailedRows = rows.map((r: any) => {
      const customer = r.customerId ? customerMap.get(r.customerId) : null;
      const items = (r.DirectSaleItems ?? []).map((i: any) => ({
        itemName: i.itemName,
        source: i.prizeId ? "prize" : "inventory",
        qty: i.qty,
        unitPrice: i.unitPrice,
        lineTotal: i.lineTotal,
      }));
      return {
        id: r.id,
        createdAt: r.createdAt,
        totalAmount: r.totalAmount,
        paymentMode: r.paymentMode,
        // Set only when the mode was corrected after the sale.
        originalPaymentMode: r.originalPaymentMode ?? null,
        paymentModeEditedAt: r.paymentModeEditedAt ?? null,
        paymentModeEditReason: r.paymentModeEditReason ?? null,
        locationId: r.locationId,
        receiptNumber: r.receiptNumber,
        notes: r.notes,
        customerId: r.customerId,
        customerName: customer?.name ?? null,
        customerPhone: customer?.phone ?? null,
        locationName: locationMap.get(r.locationId) ?? "—",
        cashierName: userMap.get(r.cashierId) ?? "Unknown",
        items,
      };
    });

    const allMatching = await DirectSale.findAll({
      where,
      include: [
        query.source
          ? { model: DirectSaleItem, where: itemInclude.where, required: true }
          : { model: DirectSaleItem },
      ],
    });

    let prizeRevenue = 0;
    let inventoryRevenue = 0;
    for (const sale of allMatching as any[]) {
      for (const item of sale.DirectSaleItems ?? []) {
        const lineTotal = parseFloat(item.lineTotal);
        if (item.prizeId) prizeRevenue += lineTotal;
        else inventoryRevenue += lineTotal;
      }
    }
    const totalRevenue = allMatching.reduce(
      (sum, r: any) => sum + parseFloat(r.totalAmount),
      0,
    );

    return {
      summary: {
        saleCount: allMatching.length,
        totalRevenue: totalRevenue.toFixed(2),
        prizeRevenue: prizeRevenue.toFixed(2),
        inventoryRevenue: inventoryRevenue.toFixed(2),
        averageSale:
          allMatching.length > 0
            ? (totalRevenue / allMatching.length).toFixed(2)
            : "0.00",
      },
      sales: detailedRows,
      pagination: { page, pageSize, total },
    };
  }
  // NEW - Card Reversal Report. Every transaction that has EVER been
  // reversed, filtered by when the reversal itself happened
  // (reversedAt), not when the original transaction happened - this
  // is an audit trail of reversal ACTIVITY in the selected range, not
  // "transactions from this range that later got reversed." Reuses
  // walletTransactionRepository's generic report helpers, same as
  // getPaymentReport above.
  async getCardReversalReport(
    creator: CreatorContext,
    query: CardReversalReportQuery,
  ) {
    const locationFilter = this.resolveLocationFilter(
      creator,
      query.locationId,
    );

    const startDate = istStart(query.startDate);
    const endDate = istEnd(query.endDate);
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 50;

    const where: any = {
      isReversed: true,
      reversedAt: { [Op.between]: [startDate, endDate] },
    };
    if (locationFilter) where.locationId = locationFilter;
    if (query.reason) where.reversalReason = query.reason;
    if (query.reversedBy) where.reversedBy = query.reversedBy;

    const [rows, total] = await Promise.all([
      walletTransactionRepository.findForReport(
        creator.tenantId,
        where,
        pageSize,
        (page - 1) * pageSize,
      ),
      walletTransactionRepository.countForReport(creator.tenantId, where),
    ]);

    const cardIds = [...new Set(rows.map((r) => r.cardId))];
    const cards = cardIds.length
      ? await Card.findAll({ where: { id: cardIds } })
      : [];
    const cardMap = new Map(cards.map((c) => [c.id, c]));

    const customerIds = [
      ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
    ] as string[];
    const customers = customerIds.length
      ? await Customer.findAll({ where: { id: customerIds } })
      : [];
    const customerMap = new Map(customers.map((c) => [c.id, c]));

    const deviceIds = [
      ...new Set(rows.map((r: any) => r.deviceId).filter(Boolean)),
    ] as string[];
    const devices = deviceIds.length
      ? await Device.findAll({
          where: { id: deviceIds },
          attributes: ["id", "name", "machineNo"],
        })
      : [];
    const deviceMap = new Map(devices.map((d) => [d.id, d]));

    const reversedByIds = [
      ...new Set(rows.map((r: any) => r.reversedBy).filter(Boolean)),
    ] as string[];
    const users = reversedByIds.length
      ? await User.findAll({ where: { id: reversedByIds } })
      : [];
    const userMap = new Map(users.map((u) => [u.id, u.name]));

    const locationIds = [...new Set(rows.map((r) => r.locationId))];
    const locations = await Promise.all(
      locationIds.map((id) =>
        locationRepository.findByIdForTenant(creator.tenantId, id),
      ),
    );
    const locationMap = new Map(
      locations.filter(Boolean).map((l) => [l!.id, l!.name]),
    );

    const detailedRows = rows.map((r: any) => {
      const card = cardMap.get(r.cardId);
      const customer = card?.customerId
        ? customerMap.get(card.customerId)
        : null;
      const device = r.deviceId ? deviceMap.get(r.deviceId) : null;
      return {
        id: r.id,
        originalType: r.type,
        createdAt: r.createdAt,
        finalAmount: r.finalAmount,
        amountMain: r.amountMain,
        amountBonus: r.amountBonus,
        amountTickets: r.amountTickets,
        cardRfid: card?.rfidUid ?? "—",
        customerName: customer?.name ?? "Unknown",
        customerPhone: customer?.phone ?? "—",
        deviceName: device?.name ?? null,
        machineNo: device?.machineNo ?? null,
        locationName: locationMap.get(r.locationId) ?? "—",
        reversalReason: r.reversalReason,
        reversalRemarks: r.reversalRemarks,
        reversedAt: r.reversedAt,
        reversedByName: r.reversedBy
          ? (userMap.get(r.reversedBy) ?? "Unknown")
          : "Unknown",
      };
    });

    // Summary reflects the FULL filtered range, same pattern every
    // other report in this file follows.
    const allMatching = await walletTransactionRepository.findAllForReport(
      creator.tenantId,
      where,
    );
    const byReason: Record<string, number> = {
      wrong_package: 0,
      cashier_error: 0,
      customer_changed_mind: 0,
      duplicate_charge: 0,
      other: 0,
    };
    let totalAmountReversed = 0;
    const byStaffCount = new Map<string, number>();
    for (const t of allMatching as any[]) {
      const reason = t.reversalReason ?? "other";
      byReason[reason] = (byReason[reason] ?? 0) + 1;
      totalAmountReversed += parseFloat(t.finalAmount || "0");
      if (t.reversedBy) {
        byStaffCount.set(
          t.reversedBy,
          (byStaffCount.get(t.reversedBy) ?? 0) + 1,
        );
      }
    }
    const staffIdsForSummary = [...byStaffCount.keys()];
    const staffUsers = staffIdsForSummary.length
      ? await User.findAll({ where: { id: staffIdsForSummary } })
      : [];
    const staffNameMap = new Map(staffUsers.map((u) => [u.id, u.name]));
    const byStaff = [...byStaffCount.entries()]
      .map(([id, count]) => ({
        staffId: id,
        staffName: staffNameMap.get(id) ?? "Unknown",
        count,
      }))
      .sort((a, b) => b.count - a.count);

    return {
      summary: {
        totalReversals: allMatching.length,
        totalAmountReversed: totalAmountReversed.toFixed(2),
        byReason,
        byStaff,
      },
      reversals: detailedRows,
      pagination: { page, pageSize, total },
    };
  }
  // NEW - VIP Customer Report. Every customer currently flagged
  // isVip: true (set by evaluateVipStatusWithinTransaction whenever a
  // single recharge crosses the branch's vipThreshold), with their
  // spending pattern over the selected date range. Location scoping
  // filters WHICH customers show up (their registered branch), not
  // which transactions count - a VIP customer's activity across any
  // branch they've played at still shows in their own row.
  async getVipCustomerReport(
    creator: CreatorContext,
    query: VipCustomerReportQuery,
  ) {
    const locationFilter = this.resolveLocationFilter(
      creator,
      query.locationId,
    );
    const startDate = istStart(query.startDate);
    const endDate = istEnd(query.endDate);
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 25;

    const customerWhere: any = { tenantId: creator.tenantId, isVip: true };
    if (locationFilter) customerWhere.locationId = { [Op.in]: locationFilter };

    let vipCustomers = await Customer.findAll({ where: customerWhere });

    if (query.search) {
      const term = query.search.toLowerCase();
      vipCustomers = vipCustomers.filter(
        (c) =>
          (c.name ?? "").toLowerCase().includes(term) ||
          (c.phone ?? "").includes(term),
      );
    }

    const total = vipCustomers.length;
    if (total === 0) {
      return {
        summary: {
          totalVipCustomers: 0,
          totalRechargedInRange: "0.00",
          totalSpentInRange: "0.00",
        },
        customers: [],
        pagination: { page, pageSize, total: 0 },
      };
    }

    const sorted = [...vipCustomers].sort((a, b) =>
      (a.name ?? "").localeCompare(b.name ?? ""),
    );
    const pageCustomers = sorted.slice((page - 1) * pageSize, page * pageSize);
    const pageCustomerIds = pageCustomers.map((c) => c.id);

    const cards = await Card.findAll({
      where: { customerId: { [Op.in]: pageCustomerIds } },
    });
    const cardIds = cards.map((c) => c.id);
    const cardsByCustomer = new Map<string, any[]>();
    for (const c of cards) {
      if (!c.customerId) continue;
      const list = cardsByCustomer.get(c.customerId) ?? [];
      list.push(c);
      cardsByCustomer.set(c.customerId, list);
    }

    const txWhere: any = {
      cardId: { [Op.in]: cardIds },
      createdAt: { [Op.between]: [startDate, endDate] },
    };
    const txs = cardIds.length
      ? await walletTransactionRepository.findAllForReport(
          creator.tenantId,
          txWhere,
        )
      : [];
    const txsByCard = new Map<string, any[]>();
    for (const t of txs) {
      const list = txsByCard.get(t.cardId) ?? [];
      list.push(t);
      txsByCard.set(t.cardId, list);
    }

    const locationIds = [
      ...new Set(pageCustomers.map((c) => c.locationId).filter(Boolean)),
    ] as string[];
    const locations = await Promise.all(
      locationIds.map((id) =>
        locationRepository.findByIdForTenant(creator.tenantId, id),
      ),
    );
    const locationMap = new Map(
      locations.filter(Boolean).map((l) => [l!.id, l!.name]),
    );

    let summaryRecharged = 0;
    let summarySpent = 0;

    const customersResult = pageCustomers
      .map((c) => {
        const myCards = cardsByCustomer.get(c.id) ?? [];
        const activeCard =
          myCards.find((cc) => cc.status === "active") ??
          myCards[myCards.length - 1];

        let recharged = 0;
        let spent = 0;
        let lastActivityAt: Date | null = null;
        for (const card of myCards) {
          const cardTxs = txsByCard.get(card.id) ?? [];
          for (const t of cardTxs) {
            const amt = parseFloat(t.finalAmount || "0");
            if (t.type === "recharge") recharged += amt;
            else if (t.type === "deduct") spent += amt;
            if (
              !lastActivityAt ||
              new Date(t.createdAt) > new Date(lastActivityAt)
            ) {
              lastActivityAt = t.createdAt;
            }
          }
        }
        summaryRecharged += recharged;
        summarySpent += spent;

        return {
          customerId: c.id,
          customerName: c.name,
          customerPhone: c.phone,
          locationName: c.locationId
            ? (locationMap.get(c.locationId) ?? "—")
            : "—",
          cardRfid: activeCard?.rfidUid ?? "—",
          currentMainBalance: activeCard?.mainBalance ?? "0.00",
          currentBonusBalance: activeCard?.bonusBalance ?? "0.00",
          currentTicketBalance: activeCard?.ticketBalance ?? 0,
          totalRechargedInRange: recharged.toFixed(2),
          totalSpentInRange: spent.toFixed(2),
          lastActivityAt,
        };
      })
      .sort(
        (a, b) => Number(b.totalSpentInRange) - Number(a.totalSpentInRange),
      );

    return {
      summary: {
        totalVipCustomers: total,
        totalRechargedInRange: summaryRecharged.toFixed(2),
        totalSpentInRange: summarySpent.toFixed(2),
      },
      customers: customersResult,
      pagination: { page, pageSize, total },
    };
  }
  // NEW - Peak Hours Report. Groups every paid play by the hour of
  // day it happened in, answering "when is the floor busiest" for
  // staffing decisions. Scoped to type: "deduct" only (a play), not
  // recharges/reversals - "when are people playing" is a different
  // question from "when do we collect payments."
  async getPeakHoursReport(
    creator: CreatorContext,
    query: { startDate: string; endDate: string; locationId?: string },
  ) {
    const locationFilter = this.resolveLocationFilter(
      creator,
      query.locationId,
    );
    const startDate = istStart(query.startDate);
    const endDate = istEnd(query.endDate);

    const where: any = {
      type: "deduct",
      createdAt: { [Op.between]: [startDate, endDate] },
    };
    if (locationFilter) where.locationId = locationFilter;

    const txs = await walletTransactionRepository.findAllForReport(
      creator.tenantId,
      where,
    );

    // 24 buckets, one per hour of day (0-23), aggregated across every
    // day in the range - "6 PM is busy" regardless of which specific
    // date it fell on.
    const hourly = Array.from({ length: 24 }, (_, hour) => ({
      hour,
      totalPlays: 0,
      totalRevenue: 0,
    }));

    for (const t of txs as any[]) {
      // FIXED - was `new Date(t.createdAt).getHours()`, which reads
      // the hour in the SERVER's own timezone (UTC on Railway), not
      // IST - a 9 PM IST sale was bucketed as 3 PM, and anything in
      // the first ~5.5 hours of the IST day rolled onto the wrong
      // hour-of-day bucket entirely. istHour (date.util.ts) is the
      // correct, IST-aware equivalent.
      const hour = istHour(new Date(t.createdAt));
      hourly[hour].totalPlays += 1;
      hourly[hour].totalRevenue += parseFloat(t.finalAmount || "0");
    }

    const formatted = hourly.map((h) => ({
      hour: h.hour,
      label: this.formatHourLabel(h.hour),
      totalPlays: h.totalPlays,
      totalRevenue: Number(h.totalRevenue.toFixed(2)),
    }));

    const peakHour = [...formatted].sort(
      (a, b) => b.totalPlays - a.totalPlays,
    )[0];

    // Also break down by day-of-week (0=Sunday...6=Saturday) - useful
    // for "are weekends busier than weekdays" at a glance, without a
    // separate endpoint.
    const dayOfWeek = Array.from({ length: 7 }, (_, day) => ({
      day,
      label: [
        "Sunday",
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
      ][day],
      totalPlays: 0,
      totalRevenue: 0,
    }));
    for (const t of txs as any[]) {
      // FIXED - was `new Date(t.createdAt).getDay()`, same UTC-vs-IST
      // bug as the hourly bucketing above: a 1 AM IST Tuesday
      // transaction is 7:30 PM UTC Monday, so getDay() was silently
      // attributing early-morning sales to the PREVIOUS calendar day.
      const day = istDayOfWeek(new Date(t.createdAt));
      dayOfWeek[day].totalPlays += 1;
      dayOfWeek[day].totalRevenue += parseFloat(t.finalAmount || "0");
    }
    const dayOfWeekFormatted = dayOfWeek.map((d) => ({
      ...d,
      totalRevenue: Number(d.totalRevenue.toFixed(2)),
    }));

    return {
      summary: {
        totalPlays: txs.length,
        totalRevenue: Number(
          (txs as any[])
            .reduce((sum, t) => sum + parseFloat(t.finalAmount || "0"), 0)
            .toFixed(2),
        ),
        peakHour: peakHour
          ? { label: peakHour.label, totalPlays: peakHour.totalPlays }
          : null,
      },
      hourly: formatted,
      dayOfWeek: dayOfWeekFormatted,
    };
  }

  private formatHourLabel(hour: number): string {
    const period = hour < 12 ? "AM" : "PM";
    const display = hour % 12 === 0 ? 12 : hour % 12;
    return `${display} ${period}`;
  }
  // NEW - Staff Performance Report. Aggregates every staff-initiated
  // transaction (cashierId present - excludes system-generated
  // "deduct" rows from device taps, which have no cashier) by who
  // processed it. Pagination is over the STAFF list, not raw
  // transactions - same reasoning as Game Report's per-device
  // pagination: the aggregated array is bounded by staff count (tens,
  // not thousands), so slicing in memory after one query is both
  // correct and cheap.
  async getStaffPerformanceReport(
    creator: CreatorContext,
    query: StaffPerformanceReportQuery,
  ) {
    const locationFilter = this.resolveLocationFilter(
      creator,
      query.locationId,
    );
    const startDate = istStart(query.startDate);
    const endDate = istEnd(query.endDate);
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 25;

    const emptyResult = {
      summary: { totalStaff: 0, totalCollection: "0.00", totalTransactions: 0 },
      staff: [] as any[],
      pagination: { total: 0, page, pageSize, totalPages: 1 },
    };

    const where: any = {
      cashierId: { [Op.ne]: null },
      createdAt: { [Op.between]: [startDate, endDate] },
    };
    if (locationFilter) where.locationId = locationFilter;

    const txs = await walletTransactionRepository.findAllForReport(
      creator.tenantId,
      where,
    );

    // Separately fetch reversals PERFORMED by staff in this range -
    // a different action (reversedBy) from the transactions above
    // (cashierId), so it needs its own query rather than being
    // folded into the same where clause.
    const reversalWhere: any = {
      isReversed: true,
      reversedBy: { [Op.ne]: null },
      reversedAt: { [Op.between]: [startDate, endDate] },
    };
    if (locationFilter) reversalWhere.locationId = locationFilter;
    const reversalTxs = await walletTransactionRepository.findAllForReport(
      creator.tenantId,
      reversalWhere,
    );

    if (txs.length === 0 && reversalTxs.length === 0) return emptyResult;

    const groups = new Map<string, any>();
    const ensureGroup = (staffId: string, fallbackDate: Date) => {
      if (!groups.has(staffId)) {
        groups.set(staffId, {
          staffId,
          transactionCount: 0,
          totalCollection: 0,
          rechargeCount: 0,
          rechargeAmount: 0,
          reissueCount: 0,
          reissueFeeAmount: 0,
          ticketsAdded: 0,
          reversalsPerformed: 0,
          lastActivityAt: fallbackDate,
        });
      }
      return groups.get(staffId);
    };

    for (const t of txs as any[]) {
      const g = ensureGroup(t.cashierId, t.createdAt);
      g.transactionCount += 1;
      const amt = parseFloat(t.finalAmount || "0");
      if (new Date(t.createdAt) > new Date(g.lastActivityAt)) {
        g.lastActivityAt = t.createdAt;
      }
      if (t.type === "recharge") {
        g.rechargeCount += 1;
        g.rechargeAmount += amt;
        g.totalCollection += amt;
      } else if (t.type === "reissue_fee") {
        g.reissueCount += 1;
        g.reissueFeeAmount += amt;
        g.totalCollection += amt;
      } else if (t.type === "ticket_credit") {
        g.ticketsAdded += t.amountTickets || 0;
      }
    }

    for (const t of reversalTxs as any[]) {
      const g = ensureGroup(t.reversedBy, t.reversedAt);
      g.reversalsPerformed += 1;
      if (new Date(t.reversedAt) > new Date(g.lastActivityAt)) {
        g.lastActivityAt = t.reversedAt;
      }
    }

    const staffIds = [...groups.keys()];
    const users = staffIds.length
      ? await User.findAll({ where: { id: staffIds } })
      : [];
    const userMap = new Map(users.map((u) => [u.id, u.name]));

    const allStaff = [...groups.values()]
      .map((g) => ({
        staffId: g.staffId,
        staffName: userMap.get(g.staffId) ?? "Unknown",
        transactionCount: g.transactionCount,
        totalCollection: Number(g.totalCollection.toFixed(2)),
        rechargeCount: g.rechargeCount,
        rechargeAmount: Number(g.rechargeAmount.toFixed(2)),
        reissueCount: g.reissueCount,
        reissueFeeAmount: Number(g.reissueFeeAmount.toFixed(2)),
        ticketsAdded: g.ticketsAdded,
        reversalsPerformed: g.reversalsPerformed,
        lastActivityAt: g.lastActivityAt,
      }))
      .sort((a, b) => b.totalCollection - a.totalCollection);

    const total = allStaff.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const staff = allStaff.slice((page - 1) * pageSize, page * pageSize);

    return {
      summary: {
        totalStaff: allStaff.length,
        totalCollection: allStaff
          .reduce((sum, s) => sum + s.totalCollection, 0)
          .toFixed(2),
        totalTransactions: allStaff.reduce(
          (sum, s) => sum + s.transactionCount,
          0,
        ),
      },
      staff,
      pagination: { total, page, pageSize, totalPages },
    };
  }

  // NEW - Branch Comparison Report. Every branch the caller can see
  // (all branches tenant-wide for tenant_super_admin, only their
  // assigned branches for location_admin), WITH zero-activity
  // branches still included - a branch that genuinely had no plays
  // this range is itself a useful signal, not something to silently
  // omit from the comparison. Pagination is over the branch list,
  // which for any real tenant is small (tens at most).
  async getBranchComparisonReport(
    creator: CreatorContext,
    query: BranchComparisonReportQuery,
  ) {
    const startDate = istStart(query.startDate);
    const endDate = istEnd(query.endDate);
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 25;

    const locationWhere: any = { tenantId: creator.tenantId };
    if (creator.role !== "tenant_super_admin") {
      locationWhere.id = { [Op.in]: creator.locationIds };
    }
    const allLocations = await Location.findAll({ where: locationWhere });

    if (allLocations.length === 0) {
      return {
        summary: { totalBranches: 0, totalRevenue: "0.00", totalPlays: 0 },
        branches: [],
        pagination: { total: 0, page, pageSize, totalPages: 1 },
      };
    }

    const locationIds = allLocations.map((l) => l.id);
    const where: any = {
      locationId: { [Op.in]: locationIds },
      createdAt: { [Op.between]: [startDate, endDate] },
    };
    const txs = await walletTransactionRepository.findAllForReport(
      creator.tenantId,
      where,
    );

    const stats = new Map<
      string,
      {
        totalPlays: number;
        totalRevenue: number;
        totalRecharged: number;
        uniqueCustomers: Set<string>;
      }
    >();
    for (const loc of allLocations) {
      stats.set(loc.id, {
        totalPlays: 0,
        totalRevenue: 0,
        totalRecharged: 0,
        uniqueCustomers: new Set(),
      });
    }
    for (const t of txs as any[]) {
      const s = stats.get(t.locationId);
      if (!s) continue;
      const amt = parseFloat(t.finalAmount || "0");
      if (t.type === "deduct") {
        s.totalPlays += 1;
        s.totalRevenue += amt;
        s.uniqueCustomers.add(t.cardId);
      } else if (t.type === "recharge") {
        s.totalRecharged += amt;
      }
    }

    const allBranches = allLocations
      .map((loc) => {
        const s = stats.get(loc.id)!;
        return {
          locationId: loc.id,
          locationName: loc.name,
          totalPlays: s.totalPlays,
          totalRevenue: Number(s.totalRevenue.toFixed(2)),
          totalRecharged: Number(s.totalRecharged.toFixed(2)),
          uniqueCustomers: s.uniqueCustomers.size,
        };
      })
      .sort((a, b) => b.totalRevenue - a.totalRevenue);

    const total = allBranches.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const branches = allBranches.slice((page - 1) * pageSize, page * pageSize);

    return {
      summary: {
        totalBranches: allBranches.length,
        totalRevenue: allBranches
          .reduce((sum, b) => sum + b.totalRevenue, 0)
          .toFixed(2),
        totalPlays: allBranches.reduce((sum, b) => sum + b.totalPlays, 0),
      },
      branches,
      pagination: { total, page, pageSize, totalPages },
    };
  }

  // NEW - New vs Returning Customer Report. "New" means the
  // customer's OWN account was created within the selected date
  // range (Customer.createdAt) - not their first transaction, since
  // a customer can be registered without immediately playing.
  // "Returning" means they transacted in this range but their
  // account predates it. This deliberately does NOT require a
  // transaction to count as "new" - a walk-in who registers but
  // hasn't recharged yet is still a genuinely new customer for
  // growth-tracking purposes.
  async getNewVsReturningReport(
    creator: CreatorContext,
    query: NewVsReturningReportQuery,
  ) {
    const locationFilter = this.resolveLocationFilter(
      creator,
      query.locationId,
    );
    const startDate = istStart(query.startDate);
    const endDate = istEnd(query.endDate);
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 25;

    const customerWhere: any = { tenantId: creator.tenantId };
    if (locationFilter) {
      customerWhere.locationId = Array.isArray(locationFilter)
        ? { [Op.in]: locationFilter }
        : locationFilter;
    }

    const newCustomerWhere: any = {
      ...customerWhere,
      createdAt: { [Op.between]: [startDate, endDate] },
    };
    const newCustomers = await Customer.findAll({ where: newCustomerWhere });
    const newCustomerIds = new Set(newCustomers.map((c) => c.id));

    // Returning = transacted in range AND their account predates
    // the range start. Found via transactions (not a customer-table
    // date filter), since "returning" is inherently about ACTIVITY,
    // not registration.
    const txWhere: any = { createdAt: { [Op.between]: [startDate, endDate] } };
    if (locationFilter) txWhere.locationId = locationFilter;
    const txs = await walletTransactionRepository.findAllForReport(
      creator.tenantId,
      txWhere,
    );

    const cardIds = [...new Set(txs.map((t) => t.cardId))];
    const cards = cardIds.length
      ? await Card.findAll({ where: { id: cardIds } })
      : [];
    const cardMap = new Map(cards.map((c) => [c.id, c]));

    const activeCustomerIds = new Set<string>();
    for (const t of txs) {
      const card = cardMap.get(t.cardId);
      if (card?.customerId) activeCustomerIds.add(card.customerId);
    }

    const returningCustomerIds = [...activeCustomerIds].filter(
      (id) => !newCustomerIds.has(id),
    );
    const returningCustomers = returningCustomerIds.length
      ? await Customer.findAll({ where: { id: returningCustomerIds } })
      : [];

    // Per-customer transaction totals, needed for both segments'
    // detail rows.
    const spendByCustomer = new Map<
      string,
      { recharged: number; spent: number; lastActivityAt: Date }
    >();
    for (const t of txs) {
      const card = cardMap.get(t.cardId);
      if (!card?.customerId) continue;
      if (!spendByCustomer.has(card.customerId)) {
        spendByCustomer.set(card.customerId, {
          recharged: 0,
          spent: 0,
          lastActivityAt: t.createdAt,
        });
      }
      const s = spendByCustomer.get(card.customerId)!;
      const amt = parseFloat(t.finalAmount || "0");
      if (t.type === "recharge") s.recharged += amt;
      else if (t.type === "deduct") s.spent += amt;
      if (new Date(t.createdAt) > new Date(s.lastActivityAt)) {
        s.lastActivityAt = t.createdAt;
      }
    }

    const buildRow = (c: any, segment: "new" | "returning") => {
      const s = spendByCustomer.get(c.id);
      return {
        customerId: c.id,
        customerName: c.name,
        customerPhone: c.phone,
        segment,
        registeredAt: c.createdAt,
        totalRecharged: (s?.recharged ?? 0).toFixed(2),
        totalSpent: (s?.spent ?? 0).toFixed(2),
        lastActivityAt: s?.lastActivityAt ?? null,
      };
    };

    let allRows = [
      ...newCustomers.map((c) => buildRow(c, "new")),
      ...returningCustomers.map((c) => buildRow(c, "returning")),
    ];

    if (query.segment) {
      allRows = allRows.filter((r) => r.segment === query.segment);
    }
    allRows.sort(
      (a, b) =>
        new Date(b.lastActivityAt ?? b.registeredAt).getTime() -
        new Date(a.lastActivityAt ?? a.registeredAt).getTime(),
    );

    const total = allRows.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const customers = allRows.slice((page - 1) * pageSize, page * pageSize);

    return {
      summary: {
        totalNew: newCustomers.length,
        totalReturning: returningCustomers.length,
        newCustomerRevenue: newCustomers
          .reduce((sum, c) => sum + (spendByCustomer.get(c.id)?.spent ?? 0), 0)
          .toFixed(2),
        returningCustomerRevenue: returningCustomers
          .reduce((sum, c) => sum + (spendByCustomer.get(c.id)?.spent ?? 0), 0)
          .toFixed(2),
      },
      customers,
      pagination: { total, page, pageSize, totalPages },
    };
  }
}

export default new ReportService();
