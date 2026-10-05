// // services/migrationReport.service.ts
// //
// // Matches the same shape/conventions your other report sections use
// // (startDate/endDate, page/pageSize, { summary, transactions,
// // pagination }) - specifically mirrored from
// // TokenRedeemReportSection.jsx's actual usage pattern, so this report
// // behaves identically to your other ones on the frontend.
// import { Op } from "sequelize";
// import WalletTransaction from "../db/models/walletTransaction";
// import Card from "../db/models/card";
// import Customer from "../db/models/customer";
// import Location from "../db/models/location";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// interface MigrationReportFilters {
//   locationId?: string;
//   startDate?: string;
//   endDate?: string;
//   page?: number;
//   pageSize?: number;
// }

// class MigrationReportService {
//   // Every legacy-system customer onboarded via
//   // cardService.migrateLegacyCustomer(), kept completely separate
//   // from every other report. This is the ONLY place migration_credit
//   // transactions should ever be surfaced - getRevenue() and every
//   // other report deliberately never sum this type, exactly so a
//   // manually-entered old balance is never mistaken for money
//   // collected today.
//   async getMigrationReport(
//     creator: CreatorContext,
//     filters: MigrationReportFilters = {},
//   ) {
//     const page = filters.page && filters.page > 0 ? filters.page : 1;
//     const pageSize =
//       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

//     const where: any = {
//       tenantId: creator.tenantId,
//       type: "migration_credit",
//     };

//     if (creator.role !== "tenant_super_admin") {
//       where.locationId = { [Op.in]: creator.locationIds };
//     }
//     if (
//       filters.locationId &&
//       (creator.role === "tenant_super_admin" ||
//         creator.locationIds.includes(filters.locationId))
//     ) {
//       where.locationId = filters.locationId;
//     }
//     if (filters.startDate || filters.endDate) {
//       where.createdAt = {};
//       if (filters.startDate)
//         where.createdAt[Op.gte] = new Date(`${filters.startDate}T00:00:00`);
//       if (filters.endDate)
//         where.createdAt[Op.lte] = new Date(`${filters.endDate}T23:59:59`);
//     }

//     // Summary always reflects the FULL filtered range, not just the
//     // current page - same reasoning every other report's stat cards
//     // already follow (the cards shouldn't reset to only what's
//     // visible on page 1).
//     const allMatchingTxs = await WalletTransaction.findAll({ where });

//     const summary = allMatchingTxs.reduce(
//       (acc, t) => ({
//         totalMigrated: acc.totalMigrated + 1,
//         totalMainBalance: acc.totalMainBalance + Number(t.amountMain),
//         totalBonusBalance: acc.totalBonusBalance + Number(t.amountBonus),
//         totalTickets: acc.totalTickets + (t.amountTickets ?? 0),
//       }),
//       {
//         totalMigrated: 0,
//         totalMainBalance: 0,
//         totalBonusBalance: 0,
//         totalTickets: 0,
//       },
//     );

//     const total = allMatchingTxs.length;
//     const totalPages = Math.max(1, Math.ceil(total / pageSize));

//     if (total === 0) {
//       return {
//         summary,
//         transactions: [],
//         pagination: { total: 0, page, pageSize, totalPages: 1 },
//       };
//     }

//     const txs = await WalletTransaction.findAll({
//       where,
//       order: [["createdAt", "DESC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });

//     const cardIds = [...new Set(txs.map((t) => t.cardId))];
//     const cards = await Card.findAll({ where: { id: cardIds } });
//     const cardMap = new Map(cards.map((c) => [c.id, c]));

//     const customerIds = [
//       ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
//     ] as string[];
//     const customers = customerIds.length
//       ? await Customer.findAll({ where: { id: customerIds } })
//       : [];
//     const customerMap = new Map(customers.map((c) => [c.id, c]));

//     const locationIds = [...new Set(txs.map((t) => t.locationId))];
//     const locations = await Location.findAll({ where: { id: locationIds } });
//     const locationMap = new Map(locations.map((l) => [l.id, l.name]));

//     const transactions = txs.map((t) => {
//       const card = cardMap.get(t.cardId);
//       const customer = card?.customerId
//         ? customerMap.get(card.customerId)
//         : null;
//       return {
//         id: t.id,
//         createdAt: t.createdAt,
//         customerId: customer?.id ?? null,
//         customerName: customer?.name ?? "Unknown",
//         customerPhone: customer?.phone ?? null,
//         legacyReference: customer?.legacyGuid ?? null,
//         rfidUid: card?.rfidUid ?? null,
//         amountMain: Number(t.amountMain),
//         amountBonus: Number(t.amountBonus),
//         amountTickets: t.amountTickets ?? 0,
//         locationName: locationMap.get(t.locationId) ?? "—",
//         receiptNumber: t.receiptNumber,
//       };
//     });

//     return {
//       summary,
//       transactions,
//       pagination: { total, page, pageSize, totalPages },
//     };
//   }
// }

// export default new MigrationReportService();

// services/migrationReport.service.ts
//
// Matches the same shape/conventions your other report sections use
// (startDate/endDate, page/pageSize, { summary, transactions,
// pagination }) - specifically mirrored from
// TokenRedeemReportSection.jsx's actual usage pattern, so this report
// behaves identically to your other ones on the frontend.
import { Op } from "sequelize";
import WalletTransaction from "../db/models/walletTransaction";
import Card from "../db/models/card";
import Customer from "../db/models/customer";
import Location from "../db/models/location";
import { istStart, istEnd } from "../utils/date.util";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

interface MigrationReportFilters {
  locationId?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
}

class MigrationReportService {
  // Every legacy-system customer onboarded via
  // cardService.migrateLegacyCustomer(), kept completely separate
  // from every other report. This is the ONLY place migration_credit
  // transactions should ever be surfaced - getRevenue() and every
  // other report deliberately never sum this type, exactly so a
  // manually-entered old balance is never mistaken for money
  // collected today.
  async getMigrationReport(
    creator: CreatorContext,
    filters: MigrationReportFilters = {},
  ) {
    const page = filters.page && filters.page > 0 ? filters.page : 1;
    const pageSize =
      filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

    const where: any = {
      tenantId: creator.tenantId,
      type: "migration_credit",
    };

    if (creator.role !== "tenant_super_admin") {
      where.locationId = { [Op.in]: creator.locationIds };
    }
    if (
      filters.locationId &&
      (creator.role === "tenant_super_admin" ||
        creator.locationIds.includes(filters.locationId))
    ) {
      where.locationId = filters.locationId;
    }
    if (filters.startDate || filters.endDate) {
      where.createdAt = {};
      if (filters.startDate)
        where.createdAt[Op.gte] = istStart(filters.startDate);
      if (filters.endDate) where.createdAt[Op.lte] = istEnd(filters.endDate);
    }

    // Summary always reflects the FULL filtered range, not just the
    // current page - same reasoning every other report's stat cards
    // already follow (the cards shouldn't reset to only what's
    // visible on page 1).
    const allMatchingTxs = await WalletTransaction.findAll({ where });

    const summary = allMatchingTxs.reduce(
      (acc, t) => ({
        totalMigrated: acc.totalMigrated + 1,
        totalMainBalance: acc.totalMainBalance + Number(t.amountMain),
        totalBonusBalance: acc.totalBonusBalance + Number(t.amountBonus),
        totalTickets: acc.totalTickets + (t.amountTickets ?? 0),
      }),
      {
        totalMigrated: 0,
        totalMainBalance: 0,
        totalBonusBalance: 0,
        totalTickets: 0,
      },
    );

    const total = allMatchingTxs.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));

    if (total === 0) {
      return {
        summary,
        transactions: [],
        pagination: { total: 0, page, pageSize, totalPages: 1 },
      };
    }

    const txs = await WalletTransaction.findAll({
      where,
      order: [["createdAt", "DESC"]],
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });

    const cardIds = [...new Set(txs.map((t) => t.cardId))];
    const cards = await Card.findAll({ where: { id: cardIds } });
    const cardMap = new Map(cards.map((c) => [c.id, c]));

    const customerIds = [
      ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
    ] as string[];
    const customers = customerIds.length
      ? await Customer.findAll({ where: { id: customerIds } })
      : [];
    const customerMap = new Map(customers.map((c) => [c.id, c]));

    const locationIds = [...new Set(txs.map((t) => t.locationId))];
    const locations = await Location.findAll({ where: { id: locationIds } });
    const locationMap = new Map(locations.map((l) => [l.id, l.name]));

    const transactions = txs.map((t) => {
      const card = cardMap.get(t.cardId);
      const customer = card?.customerId
        ? customerMap.get(card.customerId)
        : null;
      return {
        id: t.id,
        createdAt: t.createdAt,
        customerId: customer?.id ?? null,
        customerName: customer?.name ?? "Unknown",
        customerPhone: customer?.phone ?? null,
        legacyReference: customer?.legacyGuid ?? null,
        rfidUid: card?.rfidUid ?? null,
        amountMain: Number(t.amountMain),
        amountBonus: Number(t.amountBonus),
        amountTickets: t.amountTickets ?? 0,
        locationName: locationMap.get(t.locationId) ?? "—",
        receiptNumber: t.receiptNumber,
      };
    });

    return {
      summary,
      transactions,
      pagination: { total, page, pageSize, totalPages },
    };
  }
}

export default new MigrationReportService();
