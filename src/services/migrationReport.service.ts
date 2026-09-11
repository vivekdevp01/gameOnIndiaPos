// services/migrationReport.service.ts
//
// Kept as its own dedicated service rather than folded into
// report.service.ts, since I didn't have that file's current
// contents to integrate into safely. This is fully self-contained -
// no dependency on any existing report helpers - and works
// standalone. If you'd like this merged into report.service.ts to
// match its existing conventions later, paste me that file and I'll
// adapt it.
import { Op } from "sequelize";
import WalletTransaction from "../db/models/walletTransaction";
import Card from "../db/models/card";
import Customer from "../db/models/customer";
import Location from "../db/models/location";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

interface MigrationReportFilters {
  locationId?: string;
  fromDate?: string;
  toDate?: string;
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
    if (filters.fromDate || filters.toDate) {
      where.createdAt = {};
      if (filters.fromDate)
        where.createdAt[Op.gte] = new Date(filters.fromDate);
      if (filters.toDate) where.createdAt[Op.lte] = new Date(filters.toDate);
    }

    const txs = await WalletTransaction.findAll({
      where,
      order: [["createdAt", "DESC"]],
    });

    if (txs.length === 0) {
      return {
        rows: [],
        summary: {
          totalMigrated: 0,
          totalMainBalance: 0,
          totalBonusBalance: 0,
          totalTickets: 0,
        },
      };
    }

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

    const rows = txs.map((t) => {
      const card = cardMap.get(t.cardId);
      const customer = card?.customerId
        ? customerMap.get(card.customerId)
        : null;
      return {
        transactionId: t.id,
        migratedAt: t.createdAt,
        customerId: customer?.id ?? null,
        customerName: customer?.name ?? "Unknown",
        customerPhone: customer?.phone ?? null,
        legacyReference: customer?.legacyGuid ?? null,
        newCardRfid: card?.rfidUid ?? null,
        mainBalance: Number(t.amountMain),
        bonusBalance: Number(t.amountBonus),
        ticketBalance: t.amountTickets ?? 0,
        branchName: locationMap.get(t.locationId) ?? "—",
        receiptNumber: t.receiptNumber,
      };
    });

    const summary = rows.reduce(
      (acc, r) => ({
        totalMigrated: acc.totalMigrated + 1,
        totalMainBalance: acc.totalMainBalance + r.mainBalance,
        totalBonusBalance: acc.totalBonusBalance + r.bonusBalance,
        totalTickets: acc.totalTickets + r.ticketBalance,
      }),
      {
        totalMigrated: 0,
        totalMainBalance: 0,
        totalBonusBalance: 0,
        totalTickets: 0,
      },
    );

    return { rows, summary };
  }
}

export default new MigrationReportService();
