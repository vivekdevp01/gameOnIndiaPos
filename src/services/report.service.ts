// // // import { Op } from "sequelize";
// // // import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// // // import paymentSplitRepository from "../repositories/paymentSplit.repository";
// // // import { LocationRepository } from "../repositories/location.repository";
// // // import { ForbiddenError } from "../utils/errors/app.error";
// // // import User from "../db/models/user";
// // // import { PaymentReportQuery } from "../dto/report.dto";

// // // const locationRepository = new LocationRepository();

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string;
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // class ReportService {
// // //   async getPaymentReport(creator: CreatorContext, query: PaymentReportQuery) {
// // //     let locationFilter: string[] | undefined;
// // //     if (creator.role === "tenant_super_admin") {
// // //       locationFilter = query.locationId ? [query.locationId] : undefined;
// // //     } else {
// // //       if (query.locationId && !creator.locationIds.includes(query.locationId)) {
// // //         throw new ForbiddenError(
// // //           "You don't have access to that branch's reports",
// // //         );
// // //       }
// // //       locationFilter = creator.locationIds;
// // //     }

// // //     const startDate = new Date(`${query.startDate}T00:00:00`);
// // //     const endDate = new Date(`${query.endDate}T23:59:59`);
// // //     const page = query.page ?? 1;
// // //     const pageSize = query.pageSize ?? 50;

// // //     const where: any = {
// // //       type: "recharge",
// // //       createdAt: { [Op.between]: [startDate, endDate] },
// // //     };
// // //     if (locationFilter) where.locationId = locationFilter;
// // //     if (query.paymentMode) where.paymentMode = query.paymentMode;
// // //     if (query.cashierId) where.cashierId = query.cashierId;
// // //     if (!query.includeReversed) where.isReversed = false;

// // //     const [rows, total] = await Promise.all([
// // //       walletTransactionRepository.findForReport(
// // //         creator.tenantId,
// // //         where,
// // //         pageSize,
// // //         (page - 1) * pageSize,
// // //       ),
// // //       walletTransactionRepository.countForReport(creator.tenantId, where),
// // //     ]);

// // //     const cashierIds = [
// // //       ...new Set(rows.map((r) => r.cashierId).filter(Boolean)),
// // //     ] as string[];
// // //     const cashiers = cashierIds.length
// // //       ? await User.findAll({ where: { id: cashierIds } })
// // //       : [];
// // //     const cashierMap = new Map(cashiers.map((u) => [u.id, u.name]));

// // //     const locationIds = [...new Set(rows.map((r) => r.locationId))];
// // //     const locations = await Promise.all(
// // //       locationIds.map((id) =>
// // //         locationRepository.findByIdForTenant(creator.tenantId, id),
// // //       ),
// // //     );
// // //     const locationMap = new Map(
// // //       locations.filter(Boolean).map((l) => [l!.id, l!.name]),
// // //     );

// // //     const detailedRows = await Promise.all(
// // //       rows.map(async (r) => {
// // //         const splits =
// // //           r.paymentMode === "MIXED"
// // //             ? await paymentSplitRepository.findByTransaction(
// // //                 creator.tenantId,
// // //                 r.id,
// // //               )
// // //             : [];
// // //         return {
// // //           id: r.id,
// // //           createdAt: r.createdAt,
// // //           finalAmount: r.finalAmount,
// // //           amountMain: r.amountMain,
// // //           amountBonus: r.amountBonus,
// // //           paymentMode: r.paymentMode,
// // //           isReversed: (r as any).isReversed,
// // //           locationName: locationMap.get(r.locationId) ?? "—",
// // //           cashierName: r.cashierId
// // //             ? (cashierMap.get(r.cashierId) ?? "Unknown")
// // //             : "System",
// // //           splits: splits.map((s) => ({
// // //             paymentMode: s.paymentMode,
// // //             amount: s.amount,
// // //           })),
// // //         };
// // //       }),
// // //     );

// // //     const allMatching = await walletTransactionRepository.findAllForReport(
// // //       creator.tenantId,
// // //       where,
// // //     );

// // //     const byTender: Record<string, number> = { CASH: 0, CARD: 0, UPI: 0 };

// // //     for (const t of allMatching) {
// // //       if (t.paymentMode === "MIXED") {
// // //         const splits = await paymentSplitRepository.findByTransaction(
// // //           creator.tenantId,
// // //           t.id,
// // //         );
// // //         for (const s of splits) {
// // //           byTender[s.paymentMode] =
// // //             (byTender[s.paymentMode] ?? 0) + parseFloat(s.amount);
// // //         }
// // //       } else if (t.paymentMode) {
// // //         byTender[t.paymentMode] =
// // //           (byTender[t.paymentMode] ?? 0) + parseFloat(t.finalAmount);
// // //       }
// // //     }

// // //     const totalCollected = Object.values(byTender).reduce((a, b) => a + b, 0);
// // //     const transactionCount = allMatching.length;

// // //     const reversedCount = await walletTransactionRepository.countForReport(
// // //       creator.tenantId,
// // //       {
// // //         ...where,
// // //         isReversed: true,
// // //       },
// // //     );

// // //     return {
// // //       summary: {
// // //         totalCollected: totalCollected.toFixed(2),
// // //         transactionCount,
// // //         averageTransaction:
// // //           transactionCount > 0
// // //             ? (totalCollected / transactionCount).toFixed(2)
// // //             : "0.00",
// // //         byTender: {
// // //           CASH: byTender.CASH.toFixed(2),
// // //           CARD: byTender.CARD.toFixed(2),
// // //           UPI: byTender.UPI.toFixed(2),
// // //         },
// // //         reversedCount,
// // //       },
// // //       transactions: detailedRows,
// // //       pagination: { page, pageSize, total },
// // //     };
// // //   }
// // // }

// // // export default new ReportService();

// // import { Op } from "sequelize";
// // import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// // import paymentSplitRepository from "../repositories/paymentSplit.repository";
// // import { LocationRepository } from "../repositories/location.repository";
// // import { ForbiddenError } from "../utils/errors/app.error";
// // import User from "../db/models/user";
// // import { PaymentReportQuery } from "../dto/report.dto";

// // const locationRepository = new LocationRepository();

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // class ReportService {
// //   async getPaymentReport(creator: CreatorContext, query: PaymentReportQuery) {
// //     let locationFilter: string[] | undefined;
// //     if (creator.role === "tenant_super_admin") {
// //       locationFilter = query.locationId ? [query.locationId] : undefined;
// //     } else {
// //       if (query.locationId && !creator.locationIds.includes(query.locationId)) {
// //         throw new ForbiddenError(
// //           "You don't have access to that branch's reports",
// //         );
// //       }
// //       locationFilter = creator.locationIds;
// //     }

// //     const startDate = new Date(`${query.startDate}T00:00:00`);
// //     const endDate = new Date(`${query.endDate}T23:59:59`);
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

// //     // NEW - reversedBy needs resolving too, and it's often a DIFFERENT
// //     // person than the cashier who originally took the payment (a
// //     // manager reversing a cashier's mistake), so it's a separate set,
// //     // not reused from cashierIds.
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

// //     const detailedRows = await Promise.all(
// //       rows.map(async (r) => {
// //         const splits =
// //           r.paymentMode === "MIXED"
// //             ? await paymentSplitRepository.findByTransaction(
// //                 creator.tenantId,
// //                 r.id,
// //               )
// //             : [];
// //         return {
// //           id: r.id,
// //           createdAt: r.createdAt,
// //           finalAmount: r.finalAmount,
// //           amountMain: r.amountMain,
// //           amountBonus: r.amountBonus,
// //           paymentMode: r.paymentMode,
// //           isReversed: (r as any).isReversed,
// //           locationName: locationMap.get(r.locationId) ?? "—",
// //           cashierName: r.cashierId
// //             ? (userMap.get(r.cashierId) ?? "Unknown")
// //             : "System",
// //           splits: splits.map((s) => ({
// //             paymentMode: s.paymentMode,
// //             amount: s.amount,
// //           })),
// //           // NEW - the full reversal context, only meaningful when
// //           // isReversed is true, null otherwise.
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

// //     return {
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
// // }

// // export default new ReportService();

// import { Op } from "sequelize";
// import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
// import paymentSplitRepository from "../repositories/paymentSplit.repository";
// import cardReissueRepository from "../repositories/cardReissue.repository";
// import { LocationRepository } from "../repositories/location.repository";
// import { ForbiddenError } from "../utils/errors/app.error";
// import User from "../db/models/user";
// import Customer from "../db/models/customer";
// import { PaymentReportQuery, LostCardReportQuery } from "../dto/report.dto";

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

//     // const startDate = new Date(`${query.startDate}T00:00:00`);
//     // const endDate = new Date(`${query.endDate}T23:59:59`);
//     const startDate = new Date(`${query.startDate}T00:00:00.000Z`);
//     const endDate = new Date(`${query.endDate}T23:59:59.999Z`);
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

//     const detailedRows = await Promise.all(
//       rows.map(async (r) => {
//         const splits =
//           r.paymentMode === "MIXED"
//             ? await paymentSplitRepository.findByTransaction(
//                 creator.tenantId,
//                 r.id,
//               )
//             : [];
//         return {
//           id: r.id,
//           createdAt: r.createdAt,
//           finalAmount: r.finalAmount,
//           amountMain: r.amountMain,
//           amountBonus: r.amountBonus,
//           paymentMode: r.paymentMode,
//           isReversed: (r as any).isReversed,
//           locationName: locationMap.get(r.locationId) ?? "—",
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

//     return {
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

//     const startDate = new Date(`${query.startDate}T00:00:00`);
//     const endDate = new Date(`${query.endDate}T23:59:59`);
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
// }

// export default new ReportService();

import { Op } from "sequelize";
import walletTransactionRepository from "../repositories/wallettrnasaction.repository";
import paymentSplitRepository from "../repositories/paymentSplit.repository";
import cardReissueRepository from "../repositories/cardReissue.repository";
import customerPackageRepository from "../repositories/customerPackage.repository";
import { LocationRepository } from "../repositories/location.repository";
import { ForbiddenError } from "../utils/errors/app.error";
import User from "../db/models/user";
import Customer from "../db/models/customer";
import Card from "../db/models/card";
import {
  PaymentReportQuery,
  LostCardReportQuery,
  CustomerActivityReportQuery,
  CustomerPackageReportQuery,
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

    const startDate = new Date(`${query.startDate}T00:00:00`);
    const endDate = new Date(`${query.endDate}T23:59:59`);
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

    const locationIds = [...new Set(rows.map((r) => r.locationId))];
    const locations = await Promise.all(
      locationIds.map((id) =>
        locationRepository.findByIdForTenant(creator.tenantId, id),
      ),
    );
    const locationMap = new Map(
      locations.filter(Boolean).map((l) => [l!.id, l!.name]),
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
        return {
          id: r.id,
          createdAt: r.createdAt,
          finalAmount: r.finalAmount,
          amountMain: r.amountMain,
          amountBonus: r.amountBonus,
          paymentMode: r.paymentMode,
          isReversed: (r as any).isReversed,
          locationName: locationMap.get(r.locationId) ?? "—",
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
              }
            : null,
        };
      }),
    );

    const allMatching = await walletTransactionRepository.findAllForReport(
      creator.tenantId,
      where,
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

    return {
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

    const startDate = new Date(`${query.startDate}T00:00:00`);
    const endDate = new Date(`${query.endDate}T23:59:59`);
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
  async getCustomerActivityReport(
    creator: CreatorContext,
    query: CustomerActivityReportQuery,
  ) {
    const locationFilter = this.resolveLocationFilter(
      creator,
      query.locationId,
    );
    const startDate = new Date(`${query.startDate}T00:00:00`);
    const endDate = new Date(`${query.endDate}T23:59:59`);
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 25;

    const where: any = { createdAt: { [Op.between]: [startDate, endDate] } };
    if (locationFilter) where.locationId = locationFilter;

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

    const allTxs = await walletTransactionRepository.findAllForReport(
      creator.tenantId,
      where,
    );
    if (allTxs.length === 0) return emptyResult;

    const cardIds = [...new Set(allTxs.map((t) => t.cardId))];
    const cards = await Card.findAll({ where: { id: cardIds } });
    const cardMap = new Map(cards.map((c) => [c.id, c]));

    const customerIds = [
      ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
    ] as string[];
    let matchedCustomers = customerIds.length
      ? await Customer.findAll({ where: { id: customerIds } })
      : [];
    if (query.search) {
      const term = query.search.toLowerCase();
      matchedCustomers = matchedCustomers.filter(
        (c) =>
          (c.name ?? "").toLowerCase().includes(term) ||
          (c.phone ?? "").includes(term),
      );
    }
    const allowedCustomerIds = new Set(matchedCustomers.map((c) => c.id));
    const customerMap = new Map(matchedCustomers.map((c) => [c.id, c]));
    if (allowedCustomerIds.size === 0) return emptyResult;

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
    const startDate = new Date(`${query.startDate}T00:00:00`);
    const endDate = new Date(`${query.endDate}T23:59:59`);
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
}

export default new ReportService();
