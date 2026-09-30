// // services/expenseReport.service.ts
// //
// // Matches the same shape/conventions your other report sections use
// // (startDate/endDate, page/pageSize, { summary, expenses, pagination })
// // - mirrored directly from migrationReport.service.ts, so this
// // behaves identically to your other reports on the frontend.
// import { Op } from "sequelize";
// import Expense from "../db/models/expense";
// import User from "../db/models/user";
// import Location from "../db/models/location";
// import ExpenseAuditLog from "../db/models/expenseAuditLog";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// interface ExpenseReportFilters {
//   locationId?: string;
//   category?: string;
//   startDate?: string;
//   endDate?: string;
//   page?: number;
//   pageSize?: number;
// }

// const CATEGORY_LABEL: Record<string, string> = {
//   rent: "Rent",
//   utilities: "Utilities",
//   salaries: "Salaries",
//   maintenance: "Maintenance",
//   inventory: "Inventory",
//   marketing: "Marketing",
//   other: "Other",
// };

// class ExpenseReportService {
//   async getExpenseReport(
//     creator: CreatorContext,
//     filters: ExpenseReportFilters = {},
//   ) {
//     const page = filters.page && filters.page > 0 ? filters.page : 1;
//     const pageSize =
//       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

//     const where: any = { tenantId: creator.tenantId };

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
//     if (filters.category) {
//       where.category = filters.category;
//     }
//     if (filters.startDate || filters.endDate) {
//       where.expenseDate = {};
//       if (filters.startDate) where.expenseDate[Op.gte] = filters.startDate;
//       if (filters.endDate) where.expenseDate[Op.lte] = filters.endDate;
//     }

//     // Summary (total spent, entry count, category breakdown for the
//     // pie chart) always reflects the FULL filtered date range, not
//     // just the current page - same reasoning every other report's
//     // stat cards already follow. Without this, switching to page 2
//     // would make "Total Spent" and the pie chart silently wrong,
//     // showing only a fraction of what was actually spent.
//     const allMatching = await Expense.findAll({ where });

//     const categoryTotals = new Map<string, number>();
//     let totalSpent = 0;
//     for (const e of allMatching) {
//       const amt = Number(e.amount);
//       totalSpent += amt;
//       categoryTotals.set(
//         e.category,
//         (categoryTotals.get(e.category) ?? 0) + amt,
//       );
//     }

//     const byCategory = Array.from(categoryTotals.entries())
//       .map(([category, amount]) => ({
//         category,
//         label: CATEGORY_LABEL[category] ?? category,
//         amount: Math.round(amount * 100) / 100,
//       }))
//       .filter((c) => c.amount > 0)
//       .sort((a, b) => b.amount - a.amount);

//     const summary = {
//       totalSpent: Math.round(totalSpent * 100) / 100,
//       expenseCount: allMatching.length,
//       byCategory,
//       topCategory: byCategory[0] ?? null,
//     };

//     const total = allMatching.length;
//     const totalPages = Math.max(1, Math.ceil(total / pageSize));

//     if (total === 0) {
//       return {
//         summary,
//         expenses: [],
//         pagination: { total: 0, page, pageSize, totalPages: 1 },
//       };
//     }

//     const { rows } = await Expense.findAndCountAll({
//       where,
//       include: [{ model: User, as: "creator", attributes: ["id", "name"] }],
//       order: [["expenseDate", "DESC"]],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });

//     const locationIds = [...new Set(rows.map((e) => e.locationId))];
//     const locations = locationIds.length
//       ? await Location.findAll({ where: { id: locationIds } })
//       : [];
//     const locationMap = new Map(locations.map((l) => [l.id, l.name]));

//     // NEW - edit history, so the report itself shows whether an
//     // expense was edited after it was first logged, by whom, and
//     // when - not just the current values, which is all the ledger
//     // showed before. One batch query for this page's expense IDs,
//     // not N+1 - grouped so the newest edit per expense determines
//     // lastEditedAt/lastEditedByName.
//     const expenseIds = rows.map((e) => e.id);
//     const auditLogs = expenseIds.length
//       ? await ExpenseAuditLog.findAll({
//           where: {
//             tenantId: creator.tenantId,
//             expenseId: { [Op.in]: expenseIds },
//           },
//           include: [{ model: User, as: "editor", attributes: ["id", "name"] }],
//           order: [["createdAt", "DESC"]],
//         })
//       : [];
//     const editsByExpense = new Map<
//       string,
//       { count: number; lastEditedAt: Date; lastEditedByName: string }
//     >();
//     for (const log of auditLogs) {
//       const existing = editsByExpense.get(log.expenseId);
//       if (existing) {
//         existing.count += 1;
//       } else {
//         editsByExpense.set(log.expenseId, {
//           count: 1,
//           lastEditedAt: log.createdAt,
//           lastEditedByName: (log as any).editor?.name ?? "Unknown",
//         });
//       }
//     }

//     const expenses = rows.map((e) => {
//       const editInfo = editsByExpense.get(e.id);
//       return {
//         id: e.id,
//         locationId: e.locationId,
//         locationName: locationMap.get(e.locationId) ?? "—",
//         category: e.category,
//         categoryLabel: CATEGORY_LABEL[e.category] ?? e.category,
//         amount: Number(e.amount),
//         description: e.description,
//         expenseDate: e.expenseDate,
//         paymentMode: e.paymentMode,
//         creatorName: (e as any).creator?.name ?? "—",
//         wasEdited: !!editInfo,
//         editCount: editInfo?.count ?? 0,
//         lastEditedAt: editInfo?.lastEditedAt ?? null,
//         lastEditedByName: editInfo?.lastEditedByName ?? null,
//       };
//     });

//     return {
//       summary,
//       expenses,
//       pagination: { total, page, pageSize, totalPages },
//     };
//   }
// }

// export default new ExpenseReportService();

// services/expenseReport.service.ts
//
// Matches the same shape/conventions your other report sections use
// (startDate/endDate, page/pageSize, { summary, expenses, pagination })
// - mirrored directly from migrationReport.service.ts, so this
// behaves identically to your other reports on the frontend.
import { Op } from "sequelize";
import Expense from "../db/models/expense";
import User from "../db/models/user";
import Location from "../db/models/location";
import ExpenseAuditLog from "../db/models/expenseAuditLog";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

interface ExpenseReportFilters {
  locationId?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
}

const CATEGORY_LABEL: Record<string, string> = {
  rent: "Rent",
  utilities: "Utilities",
  salaries: "Salaries",
  maintenance: "Maintenance",
  inventory: "Inventory",
  marketing: "Marketing",
  other: "Other",
};

class ExpenseReportService {
  async getExpenseReport(
    creator: CreatorContext,
    filters: ExpenseReportFilters = {},
  ) {
    const page = filters.page && filters.page > 0 ? filters.page : 1;
    const pageSize =
      filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

    const where: any = { tenantId: creator.tenantId };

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
    if (filters.category) {
      where.category = filters.category;
    }
    if (filters.startDate || filters.endDate) {
      where.expenseDate = {};
      if (filters.startDate) where.expenseDate[Op.gte] = filters.startDate;
      if (filters.endDate) where.expenseDate[Op.lte] = filters.endDate;
    }

    // Summary (total spent, entry count, category breakdown for the
    // pie chart) always reflects the FULL filtered date range, not
    // just the current page - same reasoning every other report's
    // stat cards already follow. Without this, switching to page 2
    // would make "Total Spent" and the pie chart silently wrong,
    // showing only a fraction of what was actually spent.
    const allMatching = await Expense.findAll({ where });

    const categoryTotals = new Map<string, number>();
    let totalSpent = 0;
    // NEW - main-vs-petty breakdown, only meaningful for CASH
    // expenses (CARD/UPI expenses don't touch either bucket).
    let fromMain = 0;
    let fromPetty = 0;
    for (const e of allMatching) {
      const amt = Number(e.amount);
      totalSpent += amt;
      categoryTotals.set(
        e.category,
        (categoryTotals.get(e.category) ?? 0) + amt,
      );
      if (e.paymentMode === "CASH") {
        if (e.fundSource === "main") fromMain += amt;
        else fromPetty += amt;
      }
    }

    const byCategory = Array.from(categoryTotals.entries())
      .map(([category, amount]) => ({
        category,
        label: CATEGORY_LABEL[category] ?? category,
        amount: Math.round(amount * 100) / 100,
      }))
      .filter((c) => c.amount > 0)
      .sort((a, b) => b.amount - a.amount);

    const summary = {
      totalSpent: Math.round(totalSpent * 100) / 100,
      expenseCount: allMatching.length,
      byCategory,
      topCategory: byCategory[0] ?? null,
      // NEW
      cashFromMain: Math.round(fromMain * 100) / 100,
      cashFromPetty: Math.round(fromPetty * 100) / 100,
    };

    const total = allMatching.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));

    if (total === 0) {
      return {
        summary,
        expenses: [],
        pagination: { total: 0, page, pageSize, totalPages: 1 },
      };
    }

    const { rows } = await Expense.findAndCountAll({
      where,
      include: [{ model: User, as: "creator", attributes: ["id", "name"] }],
      order: [["expenseDate", "DESC"]],
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });

    const locationIds = [...new Set(rows.map((e) => e.locationId))];
    const locations = locationIds.length
      ? await Location.findAll({ where: { id: locationIds } })
      : [];
    const locationMap = new Map(locations.map((l) => [l.id, l.name]));

    // Edit history, so the report itself shows whether an expense was
    // edited after it was first logged, by whom, and when - not just
    // the current values. One batch query for this page's expense
    // IDs, not N+1.
    const expenseIds = rows.map((e) => e.id);
    const auditLogs = expenseIds.length
      ? await ExpenseAuditLog.findAll({
          where: {
            tenantId: creator.tenantId,
            expenseId: { [Op.in]: expenseIds },
          },
          include: [{ model: User, as: "editor", attributes: ["id", "name"] }],
          order: [["createdAt", "DESC"]],
        })
      : [];
    const editsByExpense = new Map<
      string,
      { count: number; lastEditedAt: Date; lastEditedByName: string }
    >();
    for (const log of auditLogs) {
      const existing = editsByExpense.get(log.expenseId);
      if (existing) {
        existing.count += 1;
      } else {
        editsByExpense.set(log.expenseId, {
          count: 1,
          lastEditedAt: log.createdAt,
          lastEditedByName: (log as any).editor?.name ?? "Unknown",
        });
      }
    }

    const expenses = rows.map((e) => {
      const editInfo = editsByExpense.get(e.id);
      return {
        id: e.id,
        locationId: e.locationId,
        locationName: locationMap.get(e.locationId) ?? "—",
        category: e.category,
        categoryLabel: CATEGORY_LABEL[e.category] ?? e.category,
        amount: Number(e.amount),
        description: e.description,
        expenseDate: e.expenseDate,
        paymentMode: e.paymentMode,
        // NEW - which cash bucket this came from (only meaningful for
        // CASH expenses).
        fundSource: e.fundSource,
        fundSourceLabel: e.fundSource === "main" ? "Main Cash" : "Petty Cash",
        creatorName: (e as any).creator?.name ?? "—",
        wasEdited: !!editInfo,
        editCount: editInfo?.count ?? 0,
        lastEditedAt: editInfo?.lastEditedAt ?? null,
        lastEditedByName: editInfo?.lastEditedByName ?? null,
      };
    });

    return {
      summary,
      expenses,
      pagination: { total, page, pageSize, totalPages },
    };
  }
}

export default new ExpenseReportService();
