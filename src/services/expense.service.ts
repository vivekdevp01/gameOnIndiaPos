// // export default new ExpenseService();
// import expenseRepository from "../repositories/expense.repository";
// import expenseAuditLogRepository from "../repositories/expense.audit.repository";
// import { LocationRepository } from "../repositories/location.repository";
// import { CreateExpenseDTO, UpdateExpenseDTO } from "../dto/expense.dto";
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import Expense from "../db/models/expense";
// import cashDrawerService from "./cashDrawer.service";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// const locationRepository = new LocationRepository();

// // The cash-drawer ledger's "note" field is a permanent, immutable
// // string written once at movement time - it can never retroactively
// // benefit from categoryLabel logic that only exists in
// // expenseReport.service.ts. This resolves the SAME custom-label-aware
// // label at the exact moment the note is written, so "China Payment"
// // shows up in the ledger, not the raw "other" enum key.
// const CATEGORY_LABEL: Record<string, string> = {
//   rent: "Rent",
//   utilities: "Utilities",
//   salaries: "Salaries",
//   maintenance: "Maintenance",
//   inventory: "Inventory",
//   marketing: "Marketing",
//   other: "Other",
// };

// function resolveCategoryLabel(
//   category: string,
//   customCategoryLabel: string | null | undefined,
// ) {
//   if (category === "other" && customCategoryLabel) return customCategoryLabel;
//   return CATEGORY_LABEL[category] ?? category;
// }

// class ExpenseService {
//   async createExpense(creator: CreatorContext, data: CreateExpenseDTO) {
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(data.locationId)
//     ) {
//       throw new ForbiddenError("You can only log expenses for your own branch");
//     }

//     const location = await locationRepository.findByIdForTenant(
//       creator.tenantId,
//       data.locationId,
//     );
//     if (!location) {
//       throw new BadRequestError(
//         `Location ${data.locationId} not found for this tenant`,
//       );
//     }

//     const expense = await expenseRepository.createForTenant(creator.tenantId, {
//       locationId: data.locationId,
//       category: data.category,
//       // Only genuinely stored when category is "other". The DTO's own
//       // refine() already guarantees this is present and non-empty
//       // whenever category === "other", so no extra validation needed
//       // here.
//       customCategoryLabel:
//         data.category === "other" ? (data as any).customCategoryLabel : null,
//       amount: data.amount.toFixed(2),
//       description: data.description ?? null,
//       expenseDate: data.expenseDate,
//       paymentMode: data.paymentMode ?? null,
//       receiptUrl: data.receiptUrl ?? null,
//       createdBy: creator.userId,
//       fundSource: (data as any).fundSource ?? "petty",
//     } as any);

//     if (expense.paymentMode === "CASH") {
//       // FIXED - the actual bug. This used to write
//       // `${expense.category}: ...` directly, so an "Other" expense
//       // with a custom label like "China Payment" showed up in the
//       // ledger as the raw literal "other: China Payment description"
//       // instead of "China Payment: description". resolveCategoryLabel()
//       // now genuinely picks the custom label whenever one exists.
//       const label = resolveCategoryLabel(
//         expense.category,
//         expense.customCategoryLabel,
//       );
//       await cashDrawerService.applyCashMovement({
//         tenantId: creator.tenantId,
//         locationId: data.locationId,
//         account: expense.fundSource,
//         amount: -Number(expense.amount),
//         movementType: "expense",
//         sourceType: "expense",
//         sourceId: expense.id,
//         performedBy: creator.userId,
//         note: `${label}: ${expense.description || "no description"}`,
//       });
//     }

//     return this.toSummary(expense);
//   }

//   async listExpenses(creator: CreatorContext, page = 1, pageSize = 20) {
//     const where =
//       creator.role === "tenant_super_admin"
//         ? {}
//         : { locationId: creator.locationIds };

//     const { rows, count } =
//       await expenseRepository.findAndCountForTenantWithCreator(
//         creator.tenantId,
//         {
//           where: where as any,
//           limit: pageSize,
//           offset: (page - 1) * pageSize,
//           order: [["expenseDate", "DESC"]],
//         },
//       );

//     return {
//       expenses: rows.map((e) => this.toSummary(e)),
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.ceil(count / pageSize),
//       },
//     };
//   }

//   async getExpenseById(creator: CreatorContext, expenseId: string) {
//     const expense = await this.findAccessible(creator, expenseId);
//     return this.toSummary(expense);
//   }

//   async updateExpense(
//     creator: CreatorContext,
//     expenseId: string,
//     data: UpdateExpenseDTO,
//   ) {
//     const expense = await this.findAccessible(creator, expenseId);

//     const { remarks, ...changes } = data;
//     const previousData = this.toSummary(expense);
//     const wasCashBefore = expense.paymentMode === "CASH";

//     const updatePayload: any = {};
//     if (changes.category !== undefined)
//       updatePayload.category = changes.category;
//     // Genuinely cleared whenever category or the label itself
//     // changes, so stale custom text from a PREVIOUS "other" edit
//     // can't linger if the category later moves off "other".
//     if (
//       (changes as any).customCategoryLabel !== undefined ||
//       changes.category !== undefined
//     ) {
//       const effectiveCategory = changes.category ?? expense.category;
//       updatePayload.customCategoryLabel =
//         effectiveCategory === "other"
//           ? ((changes as any).customCategoryLabel ??
//             expense.customCategoryLabel)
//           : null;
//     }
//     if (changes.amount !== undefined)
//       updatePayload.amount = changes.amount.toFixed(2);
//     if (changes.description !== undefined)
//       updatePayload.description = changes.description;
//     if (changes.expenseDate !== undefined)
//       updatePayload.expenseDate = changes.expenseDate;
//     if (changes.paymentMode !== undefined)
//       updatePayload.paymentMode = changes.paymentMode;
//     if (changes.receiptUrl !== undefined)
//       updatePayload.receiptUrl = changes.receiptUrl;
//     if ((changes as any).fundSource !== undefined)
//       updatePayload.fundSource = (changes as any).fundSource;

//     const updated = await expenseRepository.updateForTenant(
//       creator.tenantId,
//       expenseId,
//       updatePayload,
//     );
//     const newData = this.toSummary(updated!);

//     const isCashNow = updated!.paymentMode === "CASH";
//     if (wasCashBefore || isCashNow) {
//       await cashDrawerService.reverseMovementsForSource(
//         "expense",
//         expenseId,
//         creator.userId,
//         `Expense edited: ${remarks || "no remarks given"}`,
//       );
//       if (isCashNow) {
//         // FIXED - same resolved-label fix, applied on edit too.
//         const label = resolveCategoryLabel(
//           updated!.category,
//           updated!.customCategoryLabel,
//         );
//         await cashDrawerService.applyCashMovement({
//           tenantId: creator.tenantId,
//           locationId: updated!.locationId,
//           account: updated!.fundSource,
//           amount: -Number(updated!.amount),
//           movementType: "expense",
//           sourceType: "expense",
//           sourceId: expenseId,
//           performedBy: creator.userId,
//           note: `${label} (edited): ${updated!.description || "no description"}`,
//         });
//       }
//     }

//     await expenseAuditLogRepository.createForTenant(creator.tenantId, {
//       expenseId,
//       editedBy: creator.userId,
//       remarks,
//       previousData,
//       newData,
//     } as any);

//     return newData;
//   }

//   async getEditHistory(creator: CreatorContext, expenseId: string) {
//     await this.findAccessible(creator, expenseId);
//     const logs = await expenseAuditLogRepository.findByExpenseForTenant(
//       creator.tenantId,
//       expenseId,
//     );
//     return logs.map((log) => ({
//       id: log.id,
//       editedBy: log.editedBy,
//       editorName: (log as any).editor?.name ?? null,
//       remarks: log.remarks,
//       previousData: log.previousData,
//       newData: log.newData,
//       createdAt: log.createdAt,
//     }));
//   }

//   async deleteExpense(tenantId: string, expenseId: string) {
//     const expense = await expenseRepository.findByIdForTenant(
//       tenantId,
//       expenseId,
//     );
//     if (!expense) {
//       throw new NotFoundError("Expense not found");
//     }

//     if (expense.paymentMode === "CASH") {
//       await cashDrawerService.reverseMovementsForSource(
//         "expense",
//         expenseId,
//         expense.createdBy,
//         "Expense deleted",
//       );
//     }

//     await expenseRepository.deleteForTenant(tenantId, expenseId);
//   }

//   private async findAccessible(
//     creator: CreatorContext,
//     expenseId: string,
//   ): Promise<Expense> {
//     const expense = await expenseRepository.findByIdForTenant(
//       creator.tenantId,
//       expenseId,
//     );
//     if (!expense) {
//       throw new NotFoundError("Expense not found");
//     }
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(expense.locationId)
//     ) {
//       throw new ForbiddenError(
//         "You don't have access to this branch's expenses",
//       );
//     }
//     return expense;
//   }

//   private toSummary(expense: Expense) {
//     return {
//       id: expense.id,
//       locationId: expense.locationId,
//       category: expense.category,
//       customCategoryLabel: expense.customCategoryLabel,
//       amount: expense.amount,
//       description: expense.description,
//       expenseDate: expense.expenseDate,
//       paymentMode: expense.paymentMode,
//       fundSource: expense.fundSource,
//       receiptUrl: expense.receiptUrl,
//       createdBy: expense.createdBy,
//       creatorName: (expense as any).creator?.name ?? null,
//     };
//   }
// }

// export default new ExpenseService();

// // // import expenseRepository from "../repositories/expense.repository";
// // // import expenseAuditLogRepository from "../repositories/expense.audit.repository";
// // // import { LocationRepository } from "../repositories/location.repository";
// // // import { CreateExpenseDTO, UpdateExpenseDTO } from "../dto/expense.dto";
// // // import {
// // //   BadRequestError,
// // //   ForbiddenError,
// // //   NotFoundError,
// // // } from "../utils/errors/app.error";
// // // import Expense from "../db/models/expense";

// // // interface CreatorContext {
// // //   tenantId: string;
// // //   userId: string;
// // //   role: string;
// // //   locationIds: string[];
// // // }

// // // const locationRepository = new LocationRepository();

// // // class ExpenseService {
// // //   async createExpense(creator: CreatorContext, data: CreateExpenseDTO) {
// // //     if (
// // //       creator.role !== "tenant_super_admin" &&
// // //       !creator.locationIds.includes(data.locationId)
// // //     ) {
// // //       throw new ForbiddenError("You can only log expenses for your own branch");
// // //     }

// // //     const location = await locationRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       data.locationId,
// // //     );
// // //     if (!location) {
// // //       throw new BadRequestError(
// // //         `Location ${data.locationId} not found for this tenant`,
// // //       );
// // //     }

// // //     const expense = await expenseRepository.createForTenant(creator.tenantId, {
// // //       locationId: data.locationId,
// // //       category: data.category,
// // //       amount: data.amount.toFixed(2),
// // //       description: data.description ?? null,
// // //       expenseDate: data.expenseDate,
// // //       paymentMode: data.paymentMode ?? null,
// // //       receiptUrl: data.receiptUrl ?? null,
// // //       createdBy: creator.userId,
// // //     } as any);

// // //     return this.toSummary(expense);
// // //   }

// // //   async listExpenses(creator: CreatorContext, page = 1, pageSize = 20) {
// // //     const where =
// // //       creator.role === "tenant_super_admin"
// // //         ? {}
// // //         : { locationId: creator.locationIds };

// // //     const { rows, count } =
// // //       await expenseRepository.findAndCountForTenantWithCreator(
// // //         creator.tenantId,
// // //         {
// // //           where: where as any,
// // //           limit: pageSize,
// // //           offset: (page - 1) * pageSize,
// // //           order: [["expenseDate", "DESC"]],
// // //         },
// // //       );

// // //     return {
// // //       expenses: rows.map((e) => this.toSummary(e)),
// // //       pagination: {
// // //         page,
// // //         pageSize,
// // //         total: count,
// // //         totalPages: Math.ceil(count / pageSize),
// // //       },
// // //     };
// // //   }

// // //   async getExpenseById(creator: CreatorContext, expenseId: string) {
// // //     const expense = await this.findAccessible(creator, expenseId);
// // //     return this.toSummary(expense);
// // //   }

// // //   async updateExpense(
// // //     creator: CreatorContext,
// // //     expenseId: string,
// // //     data: UpdateExpenseDTO,
// // //   ) {
// // //     const expense = await this.findAccessible(creator, expenseId);

// // //     const { remarks, ...changes } = data;
// // //     const previousData = this.toSummary(expense);

// // //     const updatePayload: any = {};
// // //     if (changes.category !== undefined)
// // //       updatePayload.category = changes.category;
// // //     if (changes.amount !== undefined)
// // //       updatePayload.amount = changes.amount.toFixed(2);
// // //     if (changes.description !== undefined)
// // //       updatePayload.description = changes.description;
// // //     if (changes.expenseDate !== undefined)
// // //       updatePayload.expenseDate = changes.expenseDate;
// // //     if (changes.paymentMode !== undefined)
// // //       updatePayload.paymentMode = changes.paymentMode;
// // //     if (changes.receiptUrl !== undefined)
// // //       updatePayload.receiptUrl = changes.receiptUrl;

// // //     const updated = await expenseRepository.updateForTenant(
// // //       creator.tenantId,
// // //       expenseId,
// // //       updatePayload,
// // //     );
// // //     const newData = this.toSummary(updated!);

// // //     await expenseAuditLogRepository.createForTenant(creator.tenantId, {
// // //       expenseId,
// // //       editedBy: creator.userId,
// // //       remarks,
// // //       previousData,
// // //       newData,
// // //     } as any);

// // //     return newData;
// // //   }

// // //   async getEditHistory(creator: CreatorContext, expenseId: string) {
// // //     await this.findAccessible(creator, expenseId);
// // //     const logs = await expenseAuditLogRepository.findByExpenseForTenant(
// // //       creator.tenantId,
// // //       expenseId,
// // //     );
// // //     return logs.map((log) => ({
// // //       id: log.id,
// // //       editedBy: log.editedBy,
// // //       editorName: (log as any).editor?.name ?? null, // NEW
// // //       remarks: log.remarks,
// // //       previousData: log.previousData,
// // //       newData: log.newData,
// // //       createdAt: log.createdAt,
// // //     }));
// // //   }

// // //   async deleteExpense(tenantId: string, expenseId: string) {
// // //     const expense = await expenseRepository.findByIdForTenant(
// // //       tenantId,
// // //       expenseId,
// // //     );
// // //     if (!expense) {
// // //       throw new NotFoundError("Expense not found");
// // //     }
// // //     await expenseRepository.deleteForTenant(tenantId, expenseId);
// // //   }

// // //   private async findAccessible(
// // //     creator: CreatorContext,
// // //     expenseId: string,
// // //   ): Promise<Expense> {
// // //     const expense = await expenseRepository.findByIdForTenant(
// // //       creator.tenantId,
// // //       expenseId,
// // //     );
// // //     if (!expense) {
// // //       throw new NotFoundError("Expense not found");
// // //     }
// // //     if (
// // //       creator.role !== "tenant_super_admin" &&
// // //       !creator.locationIds.includes(expense.locationId)
// // //     ) {
// // //       throw new ForbiddenError(
// // //         "You don't have access to this branch's expenses",
// // //       );
// // //     }
// // //     return expense;
// // //   }

// // //   private toSummary(expense: Expense) {
// // //     return {
// // //       id: expense.id,
// // //       locationId: expense.locationId,
// // //       category: expense.category,
// // //       amount: expense.amount,
// // //       description: expense.description,
// // //       expenseDate: expense.expenseDate,
// // //       paymentMode: expense.paymentMode,
// // //       receiptUrl: expense.receiptUrl,
// // //       createdBy: expense.createdBy,
// // //       creatorName: (expense as any).creator?.name ?? null, // NEW - only populated where eager-loaded (listExpenses)
// // //     };
// // //   }
// // // }

// // // export default new ExpenseService();

// // import expenseRepository from "../repositories/expense.repository";
// // import expenseAuditLogRepository from "../repositories/expense.audit.repository";
// // import { LocationRepository } from "../repositories/location.repository";
// // import { CreateExpenseDTO, UpdateExpenseDTO } from "../dto/expense.dto";
// // import {
// //   BadRequestError,
// //   ForbiddenError,
// //   NotFoundError,
// // } from "../utils/errors/app.error";
// // import Expense from "../db/models/expense";
// // import cashDrawerService from "./cashDrawer.service";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // const locationRepository = new LocationRepository();

// // class ExpenseService {
// //   async createExpense(creator: CreatorContext, data: CreateExpenseDTO) {
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(data.locationId)
// //     ) {
// //       throw new ForbiddenError("You can only log expenses for your own branch");
// //     }

// //     const location = await locationRepository.findByIdForTenant(
// //       creator.tenantId,
// //       data.locationId,
// //     );
// //     if (!location) {
// //       throw new BadRequestError(
// //         `Location ${data.locationId} not found for this tenant`,
// //       );
// //     }

// //     const expense = await expenseRepository.createForTenant(creator.tenantId, {
// //       locationId: data.locationId,
// //       category: data.category,
// //       amount: data.amount.toFixed(2),
// //       description: data.description ?? null,
// //       expenseDate: data.expenseDate,
// //       paymentMode: data.paymentMode ?? null,
// //       receiptUrl: data.receiptUrl ?? null,
// //       createdBy: creator.userId,
// //       // NEW - which cash bucket this genuinely came out of. Only
// //       // meaningful for CASH expenses, but stored regardless - defaults
// //       // to "petty" (the common case: small day-to-day spend), a
// //       // manager explicitly picks "main" for bigger payments.
// //       fundSource: (data as any).fundSource ?? "petty",
// //     } as any);

// //     // NEW - only CASH expenses actually move drawer money. A
// //     // CARD/UPI expense is a real business expense for bookkeeping,
// //     // but never touches physical cash in the drawer.
// //     if (expense.paymentMode === "CASH") {
// //       await cashDrawerService.applyCashMovement({
// //         tenantId: creator.tenantId,
// //         locationId: data.locationId,
// //         account: expense.fundSource,
// //         amount: -Number(expense.amount),
// //         movementType: "expense",
// //         sourceType: "expense",
// //         sourceId: expense.id,
// //         performedBy: creator.userId,
// //         note: `${expense.category}: ${expense.description || "no description"}`,
// //       });
// //     }

// //     return this.toSummary(expense);
// //   }

// //   async listExpenses(creator: CreatorContext, page = 1, pageSize = 20) {
// //     const where =
// //       creator.role === "tenant_super_admin"
// //         ? {}
// //         : { locationId: creator.locationIds };

// //     const { rows, count } =
// //       await expenseRepository.findAndCountForTenantWithCreator(
// //         creator.tenantId,
// //         {
// //           where: where as any,
// //           limit: pageSize,
// //           offset: (page - 1) * pageSize,
// //           order: [["expenseDate", "DESC"]],
// //         },
// //       );

// //     return {
// //       expenses: rows.map((e) => this.toSummary(e)),
// //       pagination: {
// //         page,
// //         pageSize,
// //         total: count,
// //         totalPages: Math.ceil(count / pageSize),
// //       },
// //     };
// //   }

// //   async getExpenseById(creator: CreatorContext, expenseId: string) {
// //     const expense = await this.findAccessible(creator, expenseId);
// //     return this.toSummary(expense);
// //   }

// //   async updateExpense(
// //     creator: CreatorContext,
// //     expenseId: string,
// //     data: UpdateExpenseDTO,
// //   ) {
// //     const expense = await this.findAccessible(creator, expenseId);

// //     const { remarks, ...changes } = data;
// //     const previousData = this.toSummary(expense);
// //     const wasCashBefore = expense.paymentMode === "CASH";

// //     const updatePayload: any = {};
// //     if (changes.category !== undefined)
// //       updatePayload.category = changes.category;
// //     if (changes.amount !== undefined)
// //       updatePayload.amount = changes.amount.toFixed(2);
// //     if (changes.description !== undefined)
// //       updatePayload.description = changes.description;
// //     if (changes.expenseDate !== undefined)
// //       updatePayload.expenseDate = changes.expenseDate;
// //     if (changes.paymentMode !== undefined)
// //       updatePayload.paymentMode = changes.paymentMode;
// //     if (changes.receiptUrl !== undefined)
// //       updatePayload.receiptUrl = changes.receiptUrl;
// //     // NEW
// //     if ((changes as any).fundSource !== undefined)
// //       updatePayload.fundSource = (changes as any).fundSource;

// //     const updated = await expenseRepository.updateForTenant(
// //       creator.tenantId,
// //       expenseId,
// //       updatePayload,
// //     );
// //     const newData = this.toSummary(updated!);

// //     // NEW - genuinely reconcile the drawer if anything cash-relevant
// //     // changed (amount, fund source, or payment mode itself). Simplest
// //     // safe approach: reverse whatever was originally applied for this
// //     // expense, then re-apply fresh based on the NEW data - never try
// //     // to compute a partial delta, which is genuinely much easier to
// //     // get subtly wrong.
// //     const isCashNow = updated!.paymentMode === "CASH";
// //     if (wasCashBefore || isCashNow) {
// //       await cashDrawerService.reverseMovementsForSource(
// //         "expense",
// //         expenseId,
// //         creator.userId,
// //         `Expense edited: ${remarks || "no remarks given"}`,
// //       );
// //       if (isCashNow) {
// //         await cashDrawerService.applyCashMovement({
// //           tenantId: creator.tenantId,
// //           locationId: updated!.locationId,
// //           account: updated!.fundSource,
// //           amount: -Number(updated!.amount),
// //           movementType: "expense",
// //           sourceType: "expense",
// //           sourceId: expenseId,
// //           performedBy: creator.userId,
// //           note: `${updated!.category} (edited): ${updated!.description || "no description"}`,
// //         });
// //       }
// //     }

// //     await expenseAuditLogRepository.createForTenant(creator.tenantId, {
// //       expenseId,
// //       editedBy: creator.userId,
// //       remarks,
// //       previousData,
// //       newData,
// //     } as any);

// //     return newData;
// //   }

// //   async getEditHistory(creator: CreatorContext, expenseId: string) {
// //     await this.findAccessible(creator, expenseId);
// //     const logs = await expenseAuditLogRepository.findByExpenseForTenant(
// //       creator.tenantId,
// //       expenseId,
// //     );
// //     return logs.map((log) => ({
// //       id: log.id,
// //       editedBy: log.editedBy,
// //       editorName: (log as any).editor?.name ?? null, // NEW
// //       remarks: log.remarks,
// //       previousData: log.previousData,
// //       newData: log.newData,
// //       createdAt: log.createdAt,
// //     }));
// //   }

// //   async deleteExpense(tenantId: string, expenseId: string) {
// //     const expense = await expenseRepository.findByIdForTenant(
// //       tenantId,
// //       expenseId,
// //     );
// //     if (!expense) {
// //       throw new NotFoundError("Expense not found");
// //     }

// //     // NEW - a deleted CASH expense must genuinely give the money
// //     // back to the drawer, or the balance would permanently understate
// //     // reality. Reversed BEFORE the soft-delete.
// //     if (expense.paymentMode === "CASH") {
// //       await cashDrawerService.reverseMovementsForSource(
// //         "expense",
// //         expenseId,
// //         expense.createdBy,
// //         "Expense deleted",
// //       );
// //     }

// //     await expenseRepository.deleteForTenant(tenantId, expenseId);
// //   }

// //   private async findAccessible(
// //     creator: CreatorContext,
// //     expenseId: string,
// //   ): Promise<Expense> {
// //     const expense = await expenseRepository.findByIdForTenant(
// //       creator.tenantId,
// //       expenseId,
// //     );
// //     if (!expense) {
// //       throw new NotFoundError("Expense not found");
// //     }
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(expense.locationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You don't have access to this branch's expenses",
// //       );
// //     }
// //     return expense;
// //   }

// //   private toSummary(expense: Expense) {
// //     return {
// //       id: expense.id,
// //       locationId: expense.locationId,
// //       category: expense.category,
// //       amount: expense.amount,
// //       description: expense.description,
// //       expenseDate: expense.expenseDate,
// //       paymentMode: expense.paymentMode,
// //       fundSource: expense.fundSource, // NEW
// //       receiptUrl: expense.receiptUrl,
// //       createdBy: expense.createdBy,
// //       creatorName: (expense as any).creator?.name ?? null, // NEW - only populated where eager-loaded (listExpenses)
// //     };
// //   }
// // }

// // export default new ExpenseService();

// import expenseRepository from "../repositories/expense.repository";
// import expenseAuditLogRepository from "../repositories/expense.audit.repository";
// import { LocationRepository } from "../repositories/location.repository";
// import { CreateExpenseDTO, UpdateExpenseDTO } from "../dto/expense.dto";
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";
// import Expense from "../db/models/expense";
// import cashDrawerService from "./cashDrawer.service";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// const locationRepository = new LocationRepository();

// class ExpenseService {
//   async createExpense(creator: CreatorContext, data: CreateExpenseDTO) {
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(data.locationId)
//     ) {
//       throw new ForbiddenError("You can only log expenses for your own branch");
//     }

//     const location = await locationRepository.findByIdForTenant(
//       creator.tenantId,
//       data.locationId,
//     );
//     if (!location) {
//       throw new BadRequestError(
//         `Location ${data.locationId} not found for this tenant`,
//       );
//     }

//     const expense = await expenseRepository.createForTenant(creator.tenantId, {
//       locationId: data.locationId,
//       category: data.category,
//       // NEW - only genuinely stored when category is "other". The
//       // DTO's own refine() already guarantees this is present and
//       // non-empty whenever category === "other", so no extra
//       // validation needed here.
//       customCategoryLabel:
//         data.category === "other" ? (data as any).customCategoryLabel : null,
//       amount: data.amount.toFixed(2),
//       description: data.description ?? null,
//       expenseDate: data.expenseDate,
//       paymentMode: data.paymentMode ?? null,
//       receiptUrl: data.receiptUrl ?? null,
//       createdBy: creator.userId,
//       fundSource: (data as any).fundSource ?? "petty",
//     } as any);

//     if (expense.paymentMode === "CASH") {
//       await cashDrawerService.applyCashMovement({
//         tenantId: creator.tenantId,
//         locationId: data.locationId,
//         account: expense.fundSource,
//         amount: -Number(expense.amount),
//         movementType: "expense",
//         sourceType: "expense",
//         sourceId: expense.id,
//         performedBy: creator.userId,
//         note: `${expense.category}: ${expense.description || "no description"}`,
//       });
//     }

//     return this.toSummary(expense);
//   }

//   async listExpenses(creator: CreatorContext, page = 1, pageSize = 20) {
//     const where =
//       creator.role === "tenant_super_admin"
//         ? {}
//         : { locationId: creator.locationIds };

//     const { rows, count } =
//       await expenseRepository.findAndCountForTenantWithCreator(
//         creator.tenantId,
//         {
//           where: where as any,
//           limit: pageSize,
//           offset: (page - 1) * pageSize,
//           order: [["expenseDate", "DESC"]],
//         },
//       );

//     return {
//       expenses: rows.map((e) => this.toSummary(e)),
//       pagination: {
//         page,
//         pageSize,
//         total: count,
//         totalPages: Math.ceil(count / pageSize),
//       },
//     };
//   }

//   async getExpenseById(creator: CreatorContext, expenseId: string) {
//     const expense = await this.findAccessible(creator, expenseId);
//     return this.toSummary(expense);
//   }

//   async updateExpense(
//     creator: CreatorContext,
//     expenseId: string,
//     data: UpdateExpenseDTO,
//   ) {
//     const expense = await this.findAccessible(creator, expenseId);

//     const { remarks, ...changes } = data;
//     const previousData = this.toSummary(expense);
//     const wasCashBefore = expense.paymentMode === "CASH";

//     const updatePayload: any = {};
//     if (changes.category !== undefined)
//       updatePayload.category = changes.category;
//     // NEW - genuinely cleared whenever category or the label itself
//     // changes, so stale custom text from a PREVIOUS "other" edit
//     // can't linger if the category later moves off "other".
//     if (
//       (changes as any).customCategoryLabel !== undefined ||
//       changes.category !== undefined
//     ) {
//       const effectiveCategory = changes.category ?? expense.category;
//       updatePayload.customCategoryLabel =
//         effectiveCategory === "other"
//           ? ((changes as any).customCategoryLabel ??
//             expense.customCategoryLabel)
//           : null;
//     }
//     if (changes.amount !== undefined)
//       updatePayload.amount = changes.amount.toFixed(2);
//     if (changes.description !== undefined)
//       updatePayload.description = changes.description;
//     if (changes.expenseDate !== undefined)
//       updatePayload.expenseDate = changes.expenseDate;
//     if (changes.paymentMode !== undefined)
//       updatePayload.paymentMode = changes.paymentMode;
//     if (changes.receiptUrl !== undefined)
//       updatePayload.receiptUrl = changes.receiptUrl;
//     if ((changes as any).fundSource !== undefined)
//       updatePayload.fundSource = (changes as any).fundSource;

//     const updated = await expenseRepository.updateForTenant(
//       creator.tenantId,
//       expenseId,
//       updatePayload,
//     );
//     const newData = this.toSummary(updated!);

//     const isCashNow = updated!.paymentMode === "CASH";
//     if (wasCashBefore || isCashNow) {
//       await cashDrawerService.reverseMovementsForSource(
//         "expense",
//         expenseId,
//         creator.userId,
//         `Expense edited: ${remarks || "no remarks given"}`,
//       );
//       if (isCashNow) {
//         await cashDrawerService.applyCashMovement({
//           tenantId: creator.tenantId,
//           locationId: updated!.locationId,
//           account: updated!.fundSource,
//           amount: -Number(updated!.amount),
//           movementType: "expense",
//           sourceType: "expense",
//           sourceId: expenseId,
//           performedBy: creator.userId,
//           note: `${updated!.category} (edited): ${updated!.description || "no description"}`,
//         });
//       }
//     }

//     await expenseAuditLogRepository.createForTenant(creator.tenantId, {
//       expenseId,
//       editedBy: creator.userId,
//       remarks,
//       previousData,
//       newData,
//     } as any);

//     return newData;
//   }

//   async getEditHistory(creator: CreatorContext, expenseId: string) {
//     await this.findAccessible(creator, expenseId);
//     const logs = await expenseAuditLogRepository.findByExpenseForTenant(
//       creator.tenantId,
//       expenseId,
//     );
//     return logs.map((log) => ({
//       id: log.id,
//       editedBy: log.editedBy,
//       editorName: (log as any).editor?.name ?? null,
//       remarks: log.remarks,
//       previousData: log.previousData,
//       newData: log.newData,
//       createdAt: log.createdAt,
//     }));
//   }

//   async deleteExpense(tenantId: string, expenseId: string) {
//     const expense = await expenseRepository.findByIdForTenant(
//       tenantId,
//       expenseId,
//     );
//     if (!expense) {
//       throw new NotFoundError("Expense not found");
//     }

//     if (expense.paymentMode === "CASH") {
//       await cashDrawerService.reverseMovementsForSource(
//         "expense",
//         expenseId,
//         expense.createdBy,
//         "Expense deleted",
//       );
//     }

//     await expenseRepository.deleteForTenant(tenantId, expenseId);
//   }

//   private async findAccessible(
//     creator: CreatorContext,
//     expenseId: string,
//   ): Promise<Expense> {
//     const expense = await expenseRepository.findByIdForTenant(
//       creator.tenantId,
//       expenseId,
//     );
//     if (!expense) {
//       throw new NotFoundError("Expense not found");
//     }
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(expense.locationId)
//     ) {
//       throw new ForbiddenError(
//         "You don't have access to this branch's expenses",
//       );
//     }
//     return expense;
//   }

//   private toSummary(expense: Expense) {
//     return {
//       id: expense.id,
//       locationId: expense.locationId,
//       category: expense.category,
//       // NEW
//       customCategoryLabel: expense.customCategoryLabel,
//       amount: expense.amount,
//       description: expense.description,
//       expenseDate: expense.expenseDate,
//       paymentMode: expense.paymentMode,
//       fundSource: expense.fundSource,
//       receiptUrl: expense.receiptUrl,
//       createdBy: expense.createdBy,
//       creatorName: (expense as any).creator?.name ?? null,
//     };
//   }
// }

// export default new ExpenseService();
import expenseRepository from "../repositories/expense.repository";
import expenseAuditLogRepository from "../repositories/expense.audit.repository";
import { LocationRepository } from "../repositories/location.repository";
import { CreateExpenseDTO, UpdateExpenseDTO } from "../dto/expense.dto";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import Expense from "../db/models/expense";
import cashDrawerService from "./cashDrawer.service";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

const locationRepository = new LocationRepository();

// The cash-drawer ledger's "note" field is a permanent, immutable
// string written once at movement time - it can never retroactively
// benefit from categoryLabel logic that only exists in
// expenseReport.service.ts. This resolves the SAME custom-label-aware
// label at the exact moment the note is written, so "China Payment"
// shows up in the ledger, not the raw "other" enum key.
const CATEGORY_LABEL: Record<string, string> = {
  rent: "Rent",
  utilities: "Utilities",
  salaries: "Salaries",
  maintenance: "Maintenance",
  inventory: "Inventory",
  marketing: "Marketing",
  other: "Other",
};

function resolveCategoryLabel(
  category: string,
  customCategoryLabel: string | null | undefined,
) {
  if (category === "other" && customCategoryLabel) return customCategoryLabel;
  return CATEGORY_LABEL[category] ?? category;
}

// NEW - the one rule that keeps billType honest everywhere it's
// written: it can only ever be "gst" or "non_gst" when a receiptUrl
// actually exists alongside it. A bill type with no bill photo makes
// no sense, so rather than trust the client to never send that
// combination, this normalizes it server-side on every create/update.
function resolveBillType(
  receiptUrl: string | null | undefined,
  billType: "gst" | "non_gst" | null | undefined,
): "gst" | "non_gst" | null {
  if (!receiptUrl) return null;
  return billType ?? null;
}

class ExpenseService {
  async createExpense(creator: CreatorContext, data: CreateExpenseDTO) {
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(data.locationId)
    ) {
      throw new ForbiddenError("You can only log expenses for your own branch");
    }

    const location = await locationRepository.findByIdForTenant(
      creator.tenantId,
      data.locationId,
    );
    if (!location) {
      throw new BadRequestError(
        `Location ${data.locationId} not found for this tenant`,
      );
    }

    const expense = await expenseRepository.createForTenant(creator.tenantId, {
      locationId: data.locationId,
      category: data.category,
      // Only genuinely stored when category is "other". The DTO's own
      // refine() already guarantees this is present and non-empty
      // whenever category === "other", so no extra validation needed
      // here.
      customCategoryLabel:
        data.category === "other" ? (data as any).customCategoryLabel : null,
      amount: data.amount.toFixed(2),
      description: data.description ?? null,
      expenseDate: data.expenseDate,
      paymentMode: data.paymentMode ?? null,
      receiptUrl: data.receiptUrl ?? null,
      // NEW - normalized through resolveBillType so it's never set
      // without a receiptUrl.
      billType: resolveBillType(data.receiptUrl, (data as any).billType),
      createdBy: creator.userId,
      fundSource: (data as any).fundSource ?? "petty",
    } as any);

    if (expense.paymentMode === "CASH") {
      // FIXED - the actual bug. This used to write
      // `${expense.category}: ...` directly, so an "Other" expense
      // with a custom label like "China Payment" showed up in the
      // ledger as the raw literal "other: China Payment description"
      // instead of "China Payment: description". resolveCategoryLabel()
      // now genuinely picks the custom label whenever one exists.
      const label = resolveCategoryLabel(
        expense.category,
        expense.customCategoryLabel,
      );
      await cashDrawerService.applyCashMovement({
        tenantId: creator.tenantId,
        locationId: data.locationId,
        account: expense.fundSource,
        amount: -Number(expense.amount),
        movementType: "expense",
        sourceType: "expense",
        sourceId: expense.id,
        performedBy: creator.userId,
        note: `${label}: ${expense.description || "no description"}`,
      });
    }

    return this.toSummary(expense);
  }

  // NEW - optional billType filter, additive and backward compatible:
  // omitted, this behaves exactly as before. "gst"/"non_gst" filter on
  // the tagged column directly; "no_bill" filters on receiptUrl being
  // empty (the literal "no bill photo uploaded" case) rather than on
  // billType being null, because an OLDER receipt uploaded before this
  // field existed has a bill but no tag yet - that expense has a real
  // bill, so it shouldn't show up under "No Bill".
  async listExpenses(
    creator: CreatorContext,
    page = 1,
    pageSize = 20,
    billType?: "gst" | "non_gst" | "no_bill",
  ) {
    const where: any =
      creator.role === "tenant_super_admin"
        ? {}
        : { locationId: creator.locationIds };

    if (billType === "gst" || billType === "non_gst") {
      where.billType = billType;
    } else if (billType === "no_bill") {
      where.receiptUrl = null;
    }

    const { rows, count } =
      await expenseRepository.findAndCountForTenantWithCreator(
        creator.tenantId,
        {
          where,
          limit: pageSize,
          offset: (page - 1) * pageSize,
          order: [["expenseDate", "DESC"]],
        },
      );

    return {
      expenses: rows.map((e) => this.toSummary(e)),
      pagination: {
        page,
        pageSize,
        total: count,
        totalPages: Math.ceil(count / pageSize),
      },
    };
  }

  async getExpenseById(creator: CreatorContext, expenseId: string) {
    const expense = await this.findAccessible(creator, expenseId);
    return this.toSummary(expense);
  }

  async updateExpense(
    creator: CreatorContext,
    expenseId: string,
    data: UpdateExpenseDTO,
  ) {
    const expense = await this.findAccessible(creator, expenseId);

    const { remarks, ...changes } = data;
    const previousData = this.toSummary(expense);
    const wasCashBefore = expense.paymentMode === "CASH";

    const updatePayload: any = {};
    if (changes.category !== undefined)
      updatePayload.category = changes.category;
    // Genuinely cleared whenever category or the label itself
    // changes, so stale custom text from a PREVIOUS "other" edit
    // can't linger if the category later moves off "other".
    if (
      (changes as any).customCategoryLabel !== undefined ||
      changes.category !== undefined
    ) {
      const effectiveCategory = changes.category ?? expense.category;
      updatePayload.customCategoryLabel =
        effectiveCategory === "other"
          ? ((changes as any).customCategoryLabel ??
            expense.customCategoryLabel)
          : null;
    }
    if (changes.amount !== undefined)
      updatePayload.amount = changes.amount.toFixed(2);
    if (changes.description !== undefined)
      updatePayload.description = changes.description;
    if (changes.expenseDate !== undefined)
      updatePayload.expenseDate = changes.expenseDate;
    if (changes.paymentMode !== undefined)
      updatePayload.paymentMode = changes.paymentMode;
    if (changes.receiptUrl !== undefined)
      updatePayload.receiptUrl = changes.receiptUrl;
    if ((changes as any).fundSource !== undefined)
      updatePayload.fundSource = (changes as any).fundSource;
    // NEW - re-normalized the same way createExpense does. Re-runs
    // whenever EITHER receiptUrl or billType is actually present in
    // this edit, using whichever value wasn't changed from the
    // existing row - so clearing receiptUrl on an edit also clears
    // billType, and changing just billType on an expense that already
    // has a receipt works too.
    if (
      changes.receiptUrl !== undefined ||
      (changes as any).billType !== undefined
    ) {
      const effectiveReceiptUrl =
        changes.receiptUrl !== undefined
          ? changes.receiptUrl
          : expense.receiptUrl;
      const effectiveBillType =
        (changes as any).billType !== undefined
          ? (changes as any).billType
          : expense.billType;
      updatePayload.billType = resolveBillType(
        effectiveReceiptUrl,
        effectiveBillType,
      );
    }

    const updated = await expenseRepository.updateForTenant(
      creator.tenantId,
      expenseId,
      updatePayload,
    );
    const newData = this.toSummary(updated!);

    const isCashNow = updated!.paymentMode === "CASH";
    if (wasCashBefore || isCashNow) {
      await cashDrawerService.reverseMovementsForSource(
        "expense",
        expenseId,
        creator.userId,
        `Expense edited: ${remarks || "no remarks given"}`,
      );
      if (isCashNow) {
        // FIXED - same resolved-label fix, applied on edit too.
        const label = resolveCategoryLabel(
          updated!.category,
          updated!.customCategoryLabel,
        );
        await cashDrawerService.applyCashMovement({
          tenantId: creator.tenantId,
          locationId: updated!.locationId,
          account: updated!.fundSource,
          amount: -Number(updated!.amount),
          movementType: "expense",
          sourceType: "expense",
          sourceId: expenseId,
          performedBy: creator.userId,
          note: `${label} (edited): ${updated!.description || "no description"}`,
        });
      }
    }

    await expenseAuditLogRepository.createForTenant(creator.tenantId, {
      expenseId,
      editedBy: creator.userId,
      remarks,
      previousData,
      newData,
    } as any);

    return newData;
  }

  async getEditHistory(creator: CreatorContext, expenseId: string) {
    await this.findAccessible(creator, expenseId);
    const logs = await expenseAuditLogRepository.findByExpenseForTenant(
      creator.tenantId,
      expenseId,
    );
    return logs.map((log) => ({
      id: log.id,
      editedBy: log.editedBy,
      editorName: (log as any).editor?.name ?? null,
      remarks: log.remarks,
      previousData: log.previousData,
      newData: log.newData,
      createdAt: log.createdAt,
    }));
  }

  async deleteExpense(tenantId: string, expenseId: string) {
    const expense = await expenseRepository.findByIdForTenant(
      tenantId,
      expenseId,
    );
    if (!expense) {
      throw new NotFoundError("Expense not found");
    }

    if (expense.paymentMode === "CASH") {
      await cashDrawerService.reverseMovementsForSource(
        "expense",
        expenseId,
        expense.createdBy,
        "Expense deleted",
      );
    }

    await expenseRepository.deleteForTenant(tenantId, expenseId);
  }

  private async findAccessible(
    creator: CreatorContext,
    expenseId: string,
  ): Promise<Expense> {
    const expense = await expenseRepository.findByIdForTenant(
      creator.tenantId,
      expenseId,
    );
    if (!expense) {
      throw new NotFoundError("Expense not found");
    }
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(expense.locationId)
    ) {
      throw new ForbiddenError(
        "You don't have access to this branch's expenses",
      );
    }
    return expense;
  }

  private toSummary(expense: Expense) {
    return {
      id: expense.id,
      locationId: expense.locationId,
      category: expense.category,
      customCategoryLabel: expense.customCategoryLabel,
      amount: expense.amount,
      description: expense.description,
      expenseDate: expense.expenseDate,
      paymentMode: expense.paymentMode,
      fundSource: expense.fundSource,
      receiptUrl: expense.receiptUrl,
      // NEW
      billType: expense.billType,
      createdBy: expense.createdBy,
      creatorName: (expense as any).creator?.name ?? null,
    };
  }
}

export default new ExpenseService();
