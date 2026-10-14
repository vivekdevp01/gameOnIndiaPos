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
//     // stat cards already follow.
//     const allMatching = await Expense.findAll({ where });

//     // Keyed by category, EXCEPT "other" entries which each get their
//     // own key by custom label - so "AC Repair: ₹2,000" and "Diwali
//     // Decoration: ₹5,000" show as genuinely separate pie slices
//     // instead of both silently lumping into one generic "Other"
//     // wedge.
//     const categoryTotals = new Map<string, { label: string; amount: number }>();
//     let totalSpent = 0;
//     let fromMain = 0;
//     let fromPetty = 0;
//     for (const e of allMatching) {
//       const amt = Number(e.amount);
//       totalSpent += amt;

//       const isCustomOther = e.category === "other" && e.customCategoryLabel;
//       const key = isCustomOther ? `other:${e.customCategoryLabel}` : e.category;
//       const label = isCustomOther
//         ? e.customCategoryLabel!
//         : (CATEGORY_LABEL[e.category] ?? e.category);

//       const existing = categoryTotals.get(key);
//       categoryTotals.set(key, {
//         label,
//         amount: (existing?.amount ?? 0) + amt,
//       });

//       if (e.paymentMode === "CASH") {
//         if (e.fundSource === "main") fromMain += amt;
//         else fromPetty += amt;
//       }
//     }

//     const byCategory = Array.from(categoryTotals.entries())
//       .map(([category, { label, amount }]) => ({
//         category,
//         label,
//         amount: Math.round(amount * 100) / 100,
//       }))
//       .filter((c) => c.amount > 0)
//       .sort((a, b) => b.amount - a.amount);

//     const summary = {
//       totalSpent: Math.round(totalSpent * 100) / 100,
//       expenseCount: allMatching.length,
//       byCategory,
//       topCategory: byCategory[0] ?? null,
//       cashFromMain: Math.round(fromMain * 100) / 100,
//       cashFromPetty: Math.round(fromPetty * 100) / 100,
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
//       // FIXED - the actual sorting bug. expenseDate is DATEONLY (just
//       // the calendar date, no time) - with several entries logged on
//       // the SAME day, they all shared the exact same expenseDate
//       // value, so there was genuinely no secondary sort key and the
//       // DB returned them in whatever arbitrary order it felt like.
//       // createdAt (a real timestamp) as the tiebreaker means "most
//       // recently logged" now always sorts first whenever dates tie.
//       order: [
//         ["expenseDate", "DESC"],
//         ["createdAt", "DESC"],
//       ],
//       limit: pageSize,
//       offset: (page - 1) * pageSize,
//     });

//     const locationIds = [...new Set(rows.map((e) => e.locationId))];
//     const locations = locationIds.length
//       ? await Location.findAll({ where: { id: locationIds } })
//       : [];
//     const locationMap = new Map(locations.map((l) => [l.id, l.name]));

//     // Edit history, so the report itself shows whether an expense was
//     // edited after it was first logged, by whom, and when.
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
//         // NEW
//         customCategoryLabel: e.customCategoryLabel,
//         categoryLabel:
//           e.category === "other" && e.customCategoryLabel
//             ? e.customCategoryLabel
//             : (CATEGORY_LABEL[e.category] ?? e.category),
//         amount: Number(e.amount),
//         description: e.description,
//         expenseDate: e.expenseDate,
//         // NEW - real timestamp, so the table can show exact time and
//         // same-day entries are genuinely distinguishable.
//         createdAt: e.createdAt,
//         paymentMode: e.paymentMode,
//         fundSource: e.fundSource,
//         fundSourceLabel: e.fundSource === "main" ? "Main Cash" : "Petty Cash",
//         creatorName: (e as any).creator?.name ?? "—",
//         // NEW - this report response never carried the bill/receipt
//         // photo URL, so the PDF/Excel "Bill" column had nothing to
//         // read and always showed "—" even when a receipt was
//         // genuinely uploaded against this expense. Purely additive
//         // and optional (null when no bill was attached) - does not
//         // touch cash-drawer logic or anything else in this file.
//         receiptUrl: e.receiptUrl || null,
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

// // // services/expenseReport.service.ts
// // //
// // // Matches the same shape/conventions your other report sections use
// // // (startDate/endDate, page/pageSize, { summary, expenses, pagination })
// // // - mirrored directly from migrationReport.service.ts, so this
// // // behaves identically to your other reports on the frontend.
// // import { Op } from "sequelize";
// // import Expense from "../db/models/expense";
// // import User from "../db/models/user";
// // import Location from "../db/models/location";
// // import ExpenseAuditLog from "../db/models/expenseAuditLog";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // interface ExpenseReportFilters {
// //   locationId?: string;
// //   category?: string;
// //   startDate?: string;
// //   endDate?: string;
// //   page?: number;
// //   pageSize?: number;
// // }

// // const CATEGORY_LABEL: Record<string, string> = {
// //   rent: "Rent",
// //   utilities: "Utilities",
// //   salaries: "Salaries",
// //   maintenance: "Maintenance",
// //   inventory: "Inventory",
// //   marketing: "Marketing",
// //   other: "Other",
// // };

// // class ExpenseReportService {
// //   async getExpenseReport(
// //     creator: CreatorContext,
// //     filters: ExpenseReportFilters = {},
// //   ) {
// //     const page = filters.page && filters.page > 0 ? filters.page : 1;
// //     const pageSize =
// //       filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 25;

// //     const where: any = { tenantId: creator.tenantId };

// //     if (creator.role !== "tenant_super_admin") {
// //       where.locationId = { [Op.in]: creator.locationIds };
// //     }
// //     if (
// //       filters.locationId &&
// //       (creator.role === "tenant_super_admin" ||
// //         creator.locationIds.includes(filters.locationId))
// //     ) {
// //       where.locationId = filters.locationId;
// //     }
// //     if (filters.category) {
// //       where.category = filters.category;
// //     }
// //     if (filters.startDate || filters.endDate) {
// //       where.expenseDate = {};
// //       if (filters.startDate) where.expenseDate[Op.gte] = filters.startDate;
// //       if (filters.endDate) where.expenseDate[Op.lte] = filters.endDate;
// //     }

// //     // Summary (total spent, entry count, category breakdown for the
// //     // pie chart) always reflects the FULL filtered date range, not
// //     // just the current page - same reasoning every other report's
// //     // stat cards already follow. Without this, switching to page 2
// //     // would make "Total Spent" and the pie chart silently wrong,
// //     // showing only a fraction of what was actually spent.
// //     const allMatching = await Expense.findAll({ where });

// //     const categoryTotals = new Map<string, number>();
// //     let totalSpent = 0;
// //     for (const e of allMatching) {
// //       const amt = Number(e.amount);
// //       totalSpent += amt;
// //       categoryTotals.set(
// //         e.category,
// //         (categoryTotals.get(e.category) ?? 0) + amt,
// //       );
// //     }

// //     const byCategory = Array.from(categoryTotals.entries())
// //       .map(([category, amount]) => ({
// //         category,
// //         label: CATEGORY_LABEL[category] ?? category,
// //         amount: Math.round(amount * 100) / 100,
// //       }))
// //       .filter((c) => c.amount > 0)
// //       .sort((a, b) => b.amount - a.amount);

// //     const summary = {
// //       totalSpent: Math.round(totalSpent * 100) / 100,
// //       expenseCount: allMatching.length,
// //       byCategory,
// //       topCategory: byCategory[0] ?? null,
// //     };

// //     const total = allMatching.length;
// //     const totalPages = Math.max(1, Math.ceil(total / pageSize));

// //     if (total === 0) {
// //       return {
// //         summary,
// //         expenses: [],
// //         pagination: { total: 0, page, pageSize, totalPages: 1 },
// //       };
// //     }

// //     const { rows } = await Expense.findAndCountAll({
// //       where,
// //       include: [{ model: User, as: "creator", attributes: ["id", "name"] }],
// //       order: [["expenseDate", "DESC"]],
// //       limit: pageSize,
// //       offset: (page - 1) * pageSize,
// //     });

// //     const locationIds = [...new Set(rows.map((e) => e.locationId))];
// //     const locations = locationIds.length
// //       ? await Location.findAll({ where: { id: locationIds } })
// //       : [];
// //     const locationMap = new Map(locations.map((l) => [l.id, l.name]));

// //     // NEW - edit history, so the report itself shows whether an
// //     // expense was edited after it was first logged, by whom, and
// //     // when - not just the current values, which is all the ledger
// //     // showed before. One batch query for this page's expense IDs,
// //     // not N+1 - grouped so the newest edit per expense determines
// //     // lastEditedAt/lastEditedByName.
// //     const expenseIds = rows.map((e) => e.id);
// //     const auditLogs = expenseIds.length
// //       ? await ExpenseAuditLog.findAll({
// //           where: {
// //             tenantId: creator.tenantId,
// //             expenseId: { [Op.in]: expenseIds },
// //           },
// //           include: [{ model: User, as: "editor", attributes: ["id", "name"] }],
// //           order: [["createdAt", "DESC"]],
// //         })
// //       : [];
// //     const editsByExpense = new Map<
// //       string,
// //       { count: number; lastEditedAt: Date; lastEditedByName: string }
// //     >();
// //     for (const log of auditLogs) {
// //       const existing = editsByExpense.get(log.expenseId);
// //       if (existing) {
// //         existing.count += 1;
// //       } else {
// //         editsByExpense.set(log.expenseId, {
// //           count: 1,
// //           lastEditedAt: log.createdAt,
// //           lastEditedByName: (log as any).editor?.name ?? "Unknown",
// //         });
// //       }
// //     }

// //     const expenses = rows.map((e) => {
// //       const editInfo = editsByExpense.get(e.id);
// //       return {
// //         id: e.id,
// //         locationId: e.locationId,
// //         locationName: locationMap.get(e.locationId) ?? "—",
// //         category: e.category,
// //         categoryLabel: CATEGORY_LABEL[e.category] ?? e.category,
// //         amount: Number(e.amount),
// //         description: e.description,
// //         expenseDate: e.expenseDate,
// //         paymentMode: e.paymentMode,
// //         creatorName: (e as any).creator?.name ?? "—",
// //         wasEdited: !!editInfo,
// //         editCount: editInfo?.count ?? 0,
// //         lastEditedAt: editInfo?.lastEditedAt ?? null,
// //         lastEditedByName: editInfo?.lastEditedByName ?? null,
// //       };
// //     });

// //     return {
// //       summary,
// //       expenses,
// //       pagination: { total, page, pageSize, totalPages },
// //     };
// //   }
// // }

// // export default new ExpenseReportService();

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
//     // NEW - main-vs-petty breakdown, only meaningful for CASH
//     // expenses (CARD/UPI expenses don't touch either bucket).
//     let fromMain = 0;
//     let fromPetty = 0;
//     for (const e of allMatching) {
//       const amt = Number(e.amount);
//       totalSpent += amt;
//       categoryTotals.set(
//         e.category,
//         (categoryTotals.get(e.category) ?? 0) + amt,
//       );
//       if (e.paymentMode === "CASH") {
//         if (e.fundSource === "main") fromMain += amt;
//         else fromPetty += amt;
//       }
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
//       // NEW
//       cashFromMain: Math.round(fromMain * 100) / 100,
//       cashFromPetty: Math.round(fromPetty * 100) / 100,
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

//     // Edit history, so the report itself shows whether an expense was
//     // edited after it was first logged, by whom, and when - not just
//     // the current values. One batch query for this page's expense
//     // IDs, not N+1.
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
//         // NEW - which cash bucket this came from (only meaningful for
//         // CASH expenses).
//         fundSource: e.fundSource,
//         fundSourceLabel: e.fundSource === "main" ? "Main Cash" : "Petty Cash",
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
  // NEW - "gst"/"non_gst" filter on the tagged bill_type column;
  // "no_bill" filters on receiptUrl being empty (the literal "no
  // photo uploaded" case - see expense.service.ts's resolveBillType
  // for why that's a different thing from billType being null).
  // Omitted entirely, nothing is filtered - today's behavior.
  billType?: "gst" | "non_gst" | "no_bill";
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
    // NEW - see ExpenseReportFilters.billType's own comment for why
    // "no_bill" checks receiptUrl rather than billType.
    if (filters.billType === "gst" || filters.billType === "non_gst") {
      where.billType = filters.billType;
    } else if (filters.billType === "no_bill") {
      where.receiptUrl = null;
    }

    // Summary (total spent, entry count, category breakdown for the
    // pie chart) always reflects the FULL filtered date range, not
    // just the current page - same reasoning every other report's
    // stat cards already follow.
    const allMatching = await Expense.findAll({ where });

    // Keyed by category, EXCEPT "other" entries which each get their
    // own key by custom label - so "AC Repair: ₹2,000" and "Diwali
    // Decoration: ₹5,000" show as genuinely separate pie slices
    // instead of both silently lumping into one generic "Other"
    // wedge.
    const categoryTotals = new Map<string, { label: string; amount: number }>();
    let totalSpent = 0;
    let fromMain = 0;
    let fromPetty = 0;
    for (const e of allMatching) {
      const amt = Number(e.amount);
      totalSpent += amt;

      const isCustomOther = e.category === "other" && e.customCategoryLabel;
      const key = isCustomOther ? `other:${e.customCategoryLabel}` : e.category;
      const label = isCustomOther
        ? e.customCategoryLabel!
        : (CATEGORY_LABEL[e.category] ?? e.category);

      const existing = categoryTotals.get(key);
      categoryTotals.set(key, {
        label,
        amount: (existing?.amount ?? 0) + amt,
      });

      if (e.paymentMode === "CASH") {
        if (e.fundSource === "main") fromMain += amt;
        else fromPetty += amt;
      }
    }

    const byCategory = Array.from(categoryTotals.entries())
      .map(([category, { label, amount }]) => ({
        category,
        label,
        amount: Math.round(amount * 100) / 100,
      }))
      .filter((c) => c.amount > 0)
      .sort((a, b) => b.amount - a.amount);

    const summary = {
      totalSpent: Math.round(totalSpent * 100) / 100,
      expenseCount: allMatching.length,
      byCategory,
      topCategory: byCategory[0] ?? null,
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
      // FIXED - the actual sorting bug. expenseDate is DATEONLY (just
      // the calendar date, no time) - with several entries logged on
      // the SAME day, they all shared the exact same expenseDate
      // value, so there was genuinely no secondary sort key and the
      // DB returned them in whatever arbitrary order it felt like.
      // createdAt (a real timestamp) as the tiebreaker means "most
      // recently logged" now always sorts first whenever dates tie.
      order: [
        ["expenseDate", "DESC"],
        ["createdAt", "DESC"],
      ],
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });

    const locationIds = [...new Set(rows.map((e) => e.locationId))];
    const locations = locationIds.length
      ? await Location.findAll({ where: { id: locationIds } })
      : [];
    const locationMap = new Map(locations.map((l) => [l.id, l.name]));

    // Edit history, so the report itself shows whether an expense was
    // edited after it was first logged, by whom, and when.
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
        // NEW
        customCategoryLabel: e.customCategoryLabel,
        categoryLabel:
          e.category === "other" && e.customCategoryLabel
            ? e.customCategoryLabel
            : (CATEGORY_LABEL[e.category] ?? e.category),
        amount: Number(e.amount),
        description: e.description,
        expenseDate: e.expenseDate,
        // NEW - real timestamp, so the table can show exact time and
        // same-day entries are genuinely distinguishable.
        createdAt: e.createdAt,
        paymentMode: e.paymentMode,
        fundSource: e.fundSource,
        fundSourceLabel: e.fundSource === "main" ? "Main Cash" : "Petty Cash",
        creatorName: (e as any).creator?.name ?? "—",
        // NEW - this report response never carried the bill/receipt
        // photo URL before, so the PDF/Excel "Bill" column had
        // nothing to read and always showed "—" even when a receipt
        // was genuinely uploaded. Purely additive and optional (null
        // when no bill was attached).
        receiptUrl: e.receiptUrl || null,
        // NEW - "gst" / "non_gst" / null (no bill, or an older
        // untagged one).
        billType: e.billType || null,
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
